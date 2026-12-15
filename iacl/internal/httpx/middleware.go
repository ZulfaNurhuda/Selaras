package httpx

import (
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
)

type ctxKey int

const (
	ctxRequestID ctxKey = iota
	ctxReqInfo
)

type reqInfo struct {
	Route string
}

// CaptureRoute membungkus ServeMux agar pola rute yang cocok terekam di log akses
// walaupun middleware di antara AccessLog dan mux membuat salinan Request lewat WithContext.
func CaptureRoute(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(w, r)
		if info, ok := r.Context().Value(ctxReqInfo).(*reqInfo); ok {
			info.Route = r.Pattern
		}
	})
}

func normalizeRoute(pattern string) string {
	if pattern == "" {
		return "unmatched"
	}
	if _, rest, ok := strings.Cut(pattern, " "); ok && strings.HasPrefix(rest, "/") {
		return rest
	}
	return pattern
}

func logLevel(status int) slog.Level {
	switch {
	case status >= http.StatusInternalServerError:
		return slog.LevelError
	case status >= http.StatusBadRequest:
		return slog.LevelWarn
	default:
		return slog.LevelInfo
	}
}

// RequestIDFrom mengambil ID permintaan dari context.
func RequestIDFrom(ctx context.Context) string {
	if v, ok := ctx.Value(ctxRequestID).(string); ok {
		return v
	}
	return ""
}

// Recover menangkap panic di satu permintaan dan mengembalikan 500, sehingga satu
// upstream yang mengirim respons tak terduga tidak sampai mematikan proses IL.
func Recover(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				reqID := RequestIDFrom(r.Context())
				if reqID == "" {
					reqID = w.Header().Get("X-Request-ID")
				}
				slog.Error("panic",
					"request_id", reqID,
					"method", r.Method,
					"path", r.URL.Path,
					"panic", fmt.Sprint(rec),
				)
				WriteError(w, http.StatusInternalServerError, "internal", "Terjadi kesalahan pada server")
			}
		}()
		next.ServeHTTP(w, r)
	})
}

// RequestID menerima X-Request-ID valid dari pemanggil (aplikasi) atau membuat yang
// baru, lalu meneruskannya apa adanya ke upstream supaya satu permintaan bisa
// dilacak dari aplikasi sampai service inti.
func RequestID(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id := r.Header.Get("X-Request-ID")
		if _, err := uuid.Parse(id); err != nil {
			id = uuid.NewString()
		}
		w.Header().Set("X-Request-ID", id)
		r.Header.Set("X-Request-ID", id)
		ctx := context.WithValue(r.Context(), ctxRequestID, id)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

type statusRecorder struct {
	http.ResponseWriter
	status int
	bytes  int
}

func (s *statusRecorder) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

func (s *statusRecorder) Write(b []byte) (int, error) {
	if s.status == 0 {
		s.status = http.StatusOK
	}
	n, err := s.ResponseWriter.Write(b)
	s.bytes += n
	return n, err
}

func (s *statusRecorder) Unwrap() http.ResponseWriter { return s.ResponseWriter }

// AccessLog mencatat satu baris log JSON terstruktur per permintaan.
func AccessLog(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		info := &reqInfo{}
		ctx := context.WithValue(r.Context(), ctxReqInfo, info)
		rec := &statusRecorder{ResponseWriter: w}
		next.ServeHTTP(rec, r.WithContext(ctx))
		status := rec.status
		if status == 0 {
			status = http.StatusOK
		}
		route := info.Route
		if route == "" {
			route = r.Pattern
		}
		slog.Log(ctx, logLevel(status), "request",
			"request_id", RequestIDFrom(ctx),
			"method", r.Method,
			"route", normalizeRoute(route),
			"path", r.URL.Path,
			"status", status,
			"duration_ms", time.Since(start).Milliseconds(),
			"bytes_out", rec.bytes,
		)
	})
}

// CORS mengizinkan pemanggilan lintas origin. Aplikasi mobile sungguhan tidak
// terkena aturan CORS sama sekali (itu murni batasan browser), tapi mengizinkannya
// di sini membuat IL juga bisa diuji langsung dari pratinjau web dan dari
// perkakas browser lain tanpa membedakan jalur produksi.
func CORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type, X-API-Key, X-Request-ID")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// compressMin adalah ambang badan (1 KiB) di atas nilai ini yang baru dikompres.
const compressMin = 1 << 10

var gzipPool = sync.Pool{New: func() any { return gzip.NewWriter(io.Discard) }}

// compressWriter menahan status dan badan sampai keputusan kompresi diambil:
// badan melewati compressMin, atau handler selesai dengan badan lebih kecil.
type compressWriter struct {
	http.ResponseWriter
	status int
	buf    []byte
	gw     *gzip.Writer
	direct bool
}

func (c *compressWriter) WriteHeader(status int) {
	if c.direct || c.gw != nil {
		c.ResponseWriter.WriteHeader(status)
		return
	}
	if status == http.StatusNoContent || status == http.StatusNotModified {
		c.direct = true
		c.ResponseWriter.WriteHeader(status)
		return
	}
	c.status = status
}

func (c *compressWriter) Write(b []byte) (int, error) {
	if c.direct {
		return c.ResponseWriter.Write(b)
	}
	if c.gw != nil {
		return c.gw.Write(b)
	}
	c.buf = append(c.buf, b...)
	if len(c.buf) <= compressMin {
		return len(b), nil
	}
	return len(b), c.commit()
}

// commit mengompres bila respons belum ber-Content-Encoding. Content-Length
// dibuang karena panjangnya berlaku untuk badan asli, bukan badan ter-gzip.
func (c *compressWriter) commit() error {
	h := c.Header()
	if h.Get("Content-Encoding") != "" {
		return c.passPlain()
	}
	h.Set("Content-Encoding", "gzip")
	h.Del("Content-Length")
	c.writeStatus()
	gw := gzipPool.Get().(*gzip.Writer)
	gw.Reset(c.ResponseWriter)
	c.gw = gw
	_, err := gw.Write(c.buf)
	c.buf = nil
	return err
}

// passPlain menulis status dan badan tertahan apa adanya.
func (c *compressWriter) passPlain() error {
	c.direct = true
	c.writeStatus()
	buf := c.buf
	c.buf = nil
	if len(buf) == 0 {
		return nil
	}
	_, err := c.ResponseWriter.Write(buf)
	return err
}

// writeStatus meneruskan status tertahan. Status 0 dibiarkan supaya net/http
// memakai 200 saat badan pertama ditulis.
func (c *compressWriter) writeStatus() {
	if c.status != 0 {
		c.ResponseWriter.WriteHeader(c.status)
	}
}

// finish dipanggil setelah handler selesai. Badan yang masih tertahan berarti
// ukurannya tidak melewati compressMin, jadi keluar polos.
func (c *compressWriter) finish() {
	if c.gw != nil {
		_ = c.gw.Close()
		c.gw.Reset(io.Discard)
		gzipPool.Put(c.gw)
		return
	}
	if !c.direct {
		_ = c.passPlain()
	}
}

// Compress memampatkan respons dengan gzip, hanya bila klien menerima gzip dan
// badan melewati 1 KiB. Respons yang sudah ber-Content-Encoding, 204, dan 304
// dibiarkan apa adanya. Bila handler panik, respons tertahan dibuang dan Recover
// yang menjawab.
func Compress(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Add("Vary", "Accept-Encoding")
		cw := &compressWriter{ResponseWriter: w}
		next.ServeHTTP(cw, r)
		cw.finish()
	})
}

// ClientIP mengambil alamat klien. Header pemalsu-alamat (CF-Connecting-IP,
// X-Forwarded-For) hanya dipercaya bila paket ini datang dari jaringan proksi
// tepercaya; jika tidak, siapa pun bisa menulis header itu sendiri untuk
// melewati pembatasan laju per IP.
func ClientIP(r *http.Request, trustedCIDRs []netip.Prefix) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	addr, err := netip.ParseAddr(host)
	if err != nil {
		return host
	}
	for _, c := range trustedCIDRs {
		if c.Contains(addr) {
			if fwd := r.Header.Get("CF-Connecting-IP"); fwd != "" {
				return fwd
			}
			if fwd := r.Header.Get("X-Forwarded-For"); fwd != "" {
				return strings.TrimSpace(strings.Split(fwd, ",")[0])
			}
			break
		}
	}
	return host
}

// RateLimit membedakan pemanggil anonim (tanpa Authorization, dibatasi byIP per IP)
// dari pemanggil yang membawa Bearer. Token belum diverifikasi IL, jadi token acak
// tidak boleh membuat ember baru tanpa batas. Pemanggil Bearer karena itu harus
// lolos langit-langit IP (byIPCeiling, per IP nyata) lebih dulu, baru byUser (per
// hash token).
func RateLimit(byUser, byIP, byIPCeiling *Limiter, trustedCIDRs []netip.Prefix) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var allowed bool
			if auth := r.Header.Get("Authorization"); auth != "" {
				ip := ClientIP(r, trustedCIDRs)
				sum := sha256.Sum256([]byte(auth))
				allowed = byIPCeiling.Allow("ipc:"+ip) && byUser.Allow("user:"+hex.EncodeToString(sum[:8]))
			} else {
				allowed = byIP.Allow("ip:" + ClientIP(r, trustedCIDRs))
			}
			if !allowed {
				w.Header().Set("Retry-After", "5")
				WriteError(w, http.StatusTooManyRequests, "rate_limited", "Terlalu banyak permintaan")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// ParseCIDRs mengurai daftar CIDR dipisah koma.
func ParseCIDRs(csv string) []netip.Prefix {
	var out []netip.Prefix
	for _, s := range strings.Split(csv, ",") {
		s = strings.TrimSpace(s)
		if s == "" {
			continue
		}
		if p, err := netip.ParsePrefix(s); err == nil {
			out = append(out, p)
		}
	}
	return out
}

// LimitInFlight membatasi permintaan yang diproses bersamaan. Kelebihannya dijawab
// 503 + Retry-After (load shedding) alih-alih menumpuk di memori. Rute exempt
// (healthcheck) selalu lolos supaya Docker tidak menandai layanan sibuk sebagai mati.
func LimitInFlight(limit int, exempt string) func(http.Handler) http.Handler {
	if limit <= 0 { // nilai kosong atau salah tidak boleh menolak semua permintaan
		limit = 64
	}
	sem := make(chan struct{}, limit)
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == exempt {
				next.ServeHTTP(w, r)
				return
			}
			select {
			case sem <- struct{}{}:
				defer func() { <-sem }()
				next.ServeHTTP(w, r)
			default:
				w.Header().Set("Retry-After", "2")
				WriteError(w, http.StatusServiceUnavailable, "busy", "Server sedang sibuk, coba lagi sebentar")
			}
		})
	}
}

package httpx

import (
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"log/slog"
	"net"
	"net/http"
	"net/netip"
	"strings"
	"time"

	"github.com/google/uuid"
)

type ctxKey int

const ctxRequestID ctxKey = iota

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
				slog.Error("panic", "err", rec, "request_id", RequestIDFrom(r.Context()), "path", r.URL.Path)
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
}

func (s *statusRecorder) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

// AccessLog mencatat setiap permintaan.
func AccessLog(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		rec := &statusRecorder{ResponseWriter: w, status: 200}
		next.ServeHTTP(rec, r)
		slog.Info("request",
			"request_id", RequestIDFrom(r.Context()), "method", r.Method, "path", r.Pattern,
			"status", rec.status, "duration_ms", time.Since(start).Milliseconds())
	})
}

type gzipWriter struct {
	http.ResponseWriter
	gw *gzip.Writer
}

func (g *gzipWriter) Write(b []byte) (int, error) { return g.gw.Write(b) }

// WriteHeader buang Content-Length yang mungkin sudah ditulis handler di
// belakangnya (misalnya oleh reverse proxy yang menyalin header upstream apa
// adanya): panjang itu berlaku untuk badan ASLI, bukan badan ter-gzip yang
// sebenarnya dikirim, dan kalau dibiarkan klien akan menolak respons karena
// Content-Length tidak cocok dengan jumlah byte yang benar-benar diterima.
func (g *gzipWriter) WriteHeader(status int) {
	g.Header().Del("Content-Length")
	g.ResponseWriter.WriteHeader(status)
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

// Compress memampatkan respons dengan gzip.
func Compress(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Content-Encoding", "gzip")
		w.Header().Add("Vary", "Accept-Encoding")
		gw := gzip.NewWriter(w)
		defer func() { _ = gw.Close() }()
		next.ServeHTTP(&gzipWriter{ResponseWriter: w, gw: gw}, r)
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

// RateLimit membedakan kunci pemanggil yang membawa Bearer (dihitung dari hash
// tokennya, tanpa memverifikasi isinya, karena IL bukan pihak yang berwenang
// memverifikasi tanda tangan token) dari pemanggil anonim (dihitung dari IP).
func RateLimit(byUser, byIP *Limiter, trustedCIDRs []netip.Prefix) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var key string
			var lim *Limiter
			if auth := r.Header.Get("Authorization"); auth != "" {
				sum := sha256.Sum256([]byte(auth))
				key, lim = "user:"+hex.EncodeToString(sum[:8]), byUser
			} else {
				key, lim = "ip:"+ClientIP(r, trustedCIDRs), byIP
			}
			if !lim.Allow(key) {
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
func LimitInFlight(max int, exempt string) func(http.Handler) http.Handler {
	if max <= 0 { // nilai kosong atau salah tidak boleh menolak semua permintaan
		max = 64
	}
	sem := make(chan struct{}, max)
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

package httpx

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"net/netip"
)

// ctxClientKey menyimpan kunci klien nyata milik permintaan masuk.
const ctxClientKey ctxKey = 1

// ClientKeyFrom mengambil kunci klien dari context, kosong bila tidak ada.
func ClientKeyFrom(ctx context.Context) string {
	if v, ok := ctx.Value(ctxClientKey).(string); ok {
		return v
	}
	return ""
}

// WithClientKey menyimpan kunci klien nyata di context. Handler yang membuat
// panggilan keluar dari context permintaan ikut membawa kunci itu ke core.
func WithClientKey(trustedCIDRs []netip.Prefix) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := context.WithValue(r.Context(), ctxClientKey, ClientKey(r, trustedCIDRs))
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// ClientKey mengembalikan kunci klien nyata: IPv4 apa adanya, IPv6 dipotong ke /64
// karena satu pengguna biasanya memegang satu blok /64. Kosong bila alamat tidak
// bisa diurai.
func ClientKey(r *http.Request, trustedCIDRs []netip.Prefix) string {
	addr, err := netip.ParseAddr(ClientIP(r, trustedCIDRs))
	if err != nil {
		return ""
	}
	addr = addr.WithZone("").Unmap()
	if addr.Is4() {
		return addr.String()
	}
	p, err := addr.Prefix(64)
	if err != nil {
		return ""
	}
	return p.Addr().String()
}

// SignClientKey menandatangani kunci klien dengan HMAC-SHA256 lalu mengodekannya
// base64url tanpa padding. Core memverifikasi dengan rahasia yang sama.
// shortcut: tanpa timestamp, pemutaran ulang hanya mengulang kunci klien yang sama dan lewat TLS, naikkan bila perlu
func SignClientKey(secret []byte, key string) string {
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(key))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

// SigningTransport menambahkan X-Client-Key dan X-Client-Key-Sig ke setiap
// permintaan keluar ke core konteks sendiri. Kuncinya diambil dari context. Header
// kiriman pemanggil dibuang dulu supaya tidak bisa dipalsukan. Tanpa rahasia,
// fungsi ini mengembalikan base apa adanya.
func SigningTransport(base http.RoundTripper, secret []byte) http.RoundTripper {
	if len(secret) == 0 {
		return base
	}
	if base == nil {
		base = http.DefaultTransport
	}
	return &signingTransport{base: base, secret: secret}
}

type signingTransport struct {
	base   http.RoundTripper
	secret []byte
}

func (t *signingTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	out := req.Clone(req.Context())
	out.Header.Del("X-Client-Key")
	out.Header.Del("X-Client-Key-Sig")
	if key := ClientKeyFrom(req.Context()); key != "" {
		out.Header.Set("X-Client-Key", key)
		out.Header.Set("X-Client-Key-Sig", SignClientKey(t.secret, key))
	}
	return t.base.RoundTrip(out)
}

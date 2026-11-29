// Package proxy meneruskan permintaan apa adanya ke service inti milik konteks
// sendiri (adapter "home"). Tidak ada penerjemahan model di sini: badan dan status
// dari core dikembalikan tanpa diubah, termasuk bentuk error-nya.
package proxy

import (
	"net/http/httputil"
	"net/url"
	"regexp"
)

// Route adalah satu baris daftar putih: method persis dan pola path (regexp yang
// sudah dijangkarkan). Didaftarkan eksplisit satu per satu, tidak ada wildcard
// "/*", supaya layanan integrasi tidak diam-diam meneruskan endpoint baru yang
// belum ditinjau saat core menambah endpoint.
type Route struct {
	Method string
	Path   *regexp.Regexp
}

func mustRoute(method, pathPattern string) Route {
	return Route{Method: method, Path: regexp.MustCompile("^" + pathPattern + "$")}
}

// HomeAllowlist adalah operasi milik konteks sendiri yang diteruskan apa adanya,
// karena belum ada penerjemahan yang diperlukan (konteks lain yang menyediakan
// data berbeda, seperti Tourism atau Education, didaftarkan lewat adapter ACL
// terpisah bila kontraknya sudah disepakati).
func HomeAllowlist() []Route {
	paths := []string{
		`/api/v1/health`,
		`/api/v1/clients`,
		`/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/refresh`,
		`/api/v1/auth/logout`, `/api/v1/auth/token/exchange`,
		`/api/v1/me`,
		`/api/v1/checkins`,
		`/api/v1/wellbeing/trend`,
		`/api/v1/health-topics`, `/api/v1/health-topics/[^/]+`,
		`/api/v1/literacy/recommendations`, `/api/v1/literacy/progress`, `/api/v1/literacy/results`,
		`/api/v1/bookmarks`, `/api/v1/bookmarks/[^/]+`,
		`/api/v1/facilities/nearby`, `/api/v1/facilities/access-score`,
		`/api/v1/visit-readiness`, `/api/v1/me/visit-readiness`,
		`/\.well-known/jwks\.json`,
	}
	methodsByPath := map[string][]string{
		`/api/v1/health`:                   {"GET"},
		`/api/v1/clients`:                  {"POST"},
		`/api/v1/auth/register`:            {"POST"},
		`/api/v1/auth/login`:               {"POST"},
		`/api/v1/auth/refresh`:             {"POST"},
		`/api/v1/auth/logout`:              {"POST"},
		`/api/v1/auth/token/exchange`:      {"POST"},
		`/api/v1/me`:                       {"GET", "DELETE"},
		`/api/v1/checkins`:                 {"GET", "POST"},
		`/api/v1/wellbeing/trend`:          {"GET"},
		`/api/v1/health-topics`:            {"GET"},
		`/api/v1/health-topics/[^/]+`:      {"GET"},
		`/api/v1/literacy/recommendations`: {"GET"},
		`/api/v1/literacy/progress`:        {"GET", "POST"},
		`/api/v1/literacy/results`:         {"GET", "POST"},
		`/api/v1/bookmarks`:                {"GET", "POST"},
		`/api/v1/bookmarks/[^/]+`:          {"DELETE"},
		`/api/v1/facilities/nearby`:        {"GET"},
		`/api/v1/facilities/access-score`:  {"GET"},
		`/api/v1/visit-readiness`:          {"GET"},
		`/api/v1/me/visit-readiness`:       {"GET"},
		`/\.well-known/jwks\.json`:         {"GET"},
	}

	var out []Route
	for _, p := range paths {
		for _, m := range methodsByPath[p] {
			out = append(out, mustRoute(m, p))
		}
	}
	return out
}

// Allowed memeriksa apakah (method, path) ada di daftar putih.
func Allowed(routes []Route, method, path string) bool {
	for _, r := range routes {
		if r.Method == method && r.Path.MatchString(path) {
			return true
		}
	}
	return false
}

// NewHomeProxy membuat reverse proxy ke core sendiri. CoreBaseURL dikonfigurasi
// termasuk "/api/v1" (dipakai klien lain untuk membangun URL lengkap), tetapi IL
// sendiri memakai path yang SAMA PERSIS seperti core (satu-satu, tanpa
// penerjemahan), sehingga target reverse proxy hanya perlu scheme dan host:
// menyalin seluruh path base URL ke target akan menggandakan "/api/v1" karena
// path permintaan masuk sudah memuatnya sendiri. FlushInterval -1 membuat
// respons distream langsung tanpa buffering tambahan, penting untuk badan yang
// besar atau lambat.
func NewHomeProxy(coreBaseURL string) (*httputil.ReverseProxy, error) {
	parsed, err := url.Parse(coreBaseURL)
	if err != nil {
		return nil, err
	}
	target := &url.URL{Scheme: parsed.Scheme, Host: parsed.Host}
	rp := &httputil.ReverseProxy{
		FlushInterval: -1,
		Rewrite: func(pr *httputil.ProxyRequest) {
			pr.SetURL(target)
			pr.Out.Host = target.Host
			// Transport meminta dan membuka gzip sendiri, sehingga Compress di IL tidak
			// mengompres badan yang sudah terkompres.
			pr.Out.Header.Del("Accept-Encoding")
		},
	}
	return rp, nil
}

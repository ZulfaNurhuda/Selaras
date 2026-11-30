package proxy

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestAllowedMatchesRegisteredRoutesOnly(t *testing.T) {
	routes := HomeAllowlist()

	allowed := []struct{ method, path string }{
		{"GET", "/api/v1/health"},
		{"POST", "/api/v1/auth/login"},
		{"GET", "/api/v1/health-topics/tidur-sehat"},
		{"DELETE", "/api/v1/bookmarks/abc-123"},
		{"GET", "/.well-known/jwks.json"},
	}
	for _, c := range allowed {
		if !Allowed(routes, c.method, c.path) {
			t.Fatalf("%s %s seharusnya diizinkan", c.method, c.path)
		}
	}

	denied := []struct{ method, path string }{
		{"DELETE", "/api/v1/health"},          // method tidak cocok untuk path ini
		{"GET", "/api/v1/admin/anything"},     // path tidak terdaftar
		{"POST", "/api/v1/health-topics/x/y"}, // path lebih dalam dari yang terdaftar
		{"GET", "/api/v1/../etc/passwd"},      // percobaan jalan keluar path
	}
	for _, c := range denied {
		if Allowed(routes, c.method, c.path) {
			t.Fatalf("%s %s seharusnya DITOLAK", c.method, c.path)
		}
	}
}

func TestHomeProxyForwardsPathWithoutDuplicatingPrefix(t *testing.T) {
	var gotPath, gotAuth string
	core := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotPath = r.URL.Path
		gotAuth = r.Header.Get("Authorization")
		w.WriteHeader(http.StatusTeapot)
		_, _ = w.Write([]byte("dari core"))
	}))
	defer core.Close()

	rp, err := NewHomeProxy(core.URL + "/api/v1")
	if err != nil {
		t.Fatal(err)
	}

	req := httptest.NewRequestWithContext(context.Background(), "GET", "/api/v1/checkins", nil)
	req.Header.Set("Authorization", "Bearer rahasia-token")
	rec := httptest.NewRecorder()
	rp.ServeHTTP(rec, req)

	if gotPath != "/api/v1/checkins" {
		t.Fatalf("path yang diterima core = %q, mau /api/v1/checkins (jangan digandakan)", gotPath)
	}
	if gotAuth != "Bearer rahasia-token" {
		t.Fatal("header Authorization harus diteruskan apa adanya, IL tidak memverifikasinya sendiri")
	}
	if rec.Code != http.StatusTeapot {
		t.Fatalf("status dari core harus diteruskan apa adanya, dapat %d", rec.Code)
	}
	body, _ := io.ReadAll(rec.Body)
	if string(body) != "dari core" {
		t.Fatalf("badan dari core harus diteruskan apa adanya, dapat %q", body)
	}
}

package proxy

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/zulfanurhuda/selaras-il/internal/httpx"
)

// TestHomeProxyMengirimKunciKlienBertandatangan memastikan kunci klien dari
// middleware sampai ke core lewat reverse proxy, bersama tanda tangannya.
func TestHomeProxyMengirimKunciKlienBertandatangan(t *testing.T) {
	secret := make([]byte, 32)
	var gotKey, gotSig string
	core := httptest.NewServer(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) {
		gotKey = r.Header.Get("X-Client-Key")
		gotSig = r.Header.Get("X-Client-Key-Sig")
	}))
	defer core.Close()

	rp, err := NewHomeProxy(core.URL + "/api/v1")
	if err != nil {
		t.Fatal(err)
	}
	rp.Transport = httpx.SigningTransport(nil, secret)

	handler := httpx.WithClientKey(nil)(rp)
	req := httptest.NewRequestWithContext(context.Background(), "GET", "/api/v1/checkins", nil)
	req.RemoteAddr = "203.0.113.9:1"
	handler.ServeHTTP(httptest.NewRecorder(), req)

	if gotKey != "203.0.113.9" {
		t.Fatalf("X-Client-Key = %q, mau 203.0.113.9", gotKey)
	}
	if want := httpx.SignClientKey(secret, "203.0.113.9"); gotSig != want {
		t.Fatalf("X-Client-Key-Sig = %q, mau %q", gotSig, want)
	}
}

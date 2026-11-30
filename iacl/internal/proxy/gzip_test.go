package proxy

import (
	"compress/gzip"
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

// Core mengompres bila diminta, sedangkan IL mengompres lagi. Proxy harus
// meneruskan badan yang belum terkompres.
func TestHomeProxyReturnsPlainBodyFromGzippingCore(t *testing.T) {
	core := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Encoding", "gzip")
		zw := gzip.NewWriter(w)
		_, _ = io.WriteString(zw, `{"ok":true}`)
		_ = zw.Close()
	}))
	defer core.Close()
	rp, err := NewHomeProxy(core.URL + "/api/v1")
	if err != nil {
		t.Fatal(err)
	}
	req := httptest.NewRequestWithContext(context.Background(), "GET", "/api/v1/health-topics", nil)
	req.Header.Set("Accept-Encoding", "gzip, br")
	rec := httptest.NewRecorder()
	rp.ServeHTTP(rec, req)
	if rec.Body.String() != `{"ok":true}` || rec.Header().Get("Content-Encoding") != "" {
		t.Fatalf("encoding=%q badan=%q", rec.Header().Get("Content-Encoding"), rec.Body)
	}
}

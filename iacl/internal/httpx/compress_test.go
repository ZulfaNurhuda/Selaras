package httpx

import (
	"compress/gzip"
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
)

// TestCompressDropsStaleContentLength mencegah regresi: sebuah handler di
// belakang Compress (misalnya reverse proxy yang menyalin header upstream apa
// adanya) bisa menulis Content-Length untuk badan ASLI sebelum di-gzip. Bila
// header itu tidak dibuang, klien menerima Content-Length yang tidak cocok
// dengan jumlah byte gzip yang sebenarnya dikirim dan menolak responsnya.
func TestCompressDropsStaleContentLength(t *testing.T) {
	body := []byte(`{"hello":"world, ini badan yang cukup panjang supaya gzip benar-benar mengubah ukurannya"}`)

	handler := Compress(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		// Simulasikan reverse proxy yang menyalin Content-Length upstream (badan
		// asli, belum di-gzip) sebelum menulis status dan badan.
		w.Header().Set("Content-Length", strconv.Itoa(len(body)))
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(body)
	}))

	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	req.Header.Set("Accept-Encoding", "gzip")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if cl := rec.Header().Get("Content-Length"); cl != "" {
		t.Fatalf("Content-Length basi harus dibuang, masih ada: %q", cl)
	}

	gr, err := gzip.NewReader(rec.Body)
	if err != nil {
		t.Fatalf("badan respons harus berupa gzip valid: %v", err)
	}
	got, err := io.ReadAll(gr)
	if err != nil {
		t.Fatalf("gagal mengurai gzip: %v", err)
	}
	if string(got) != string(body) {
		t.Fatalf("badan setelah dekompresi = %q, mau %q", got, body)
	}
}

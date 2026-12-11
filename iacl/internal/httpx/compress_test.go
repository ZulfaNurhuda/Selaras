package httpx

import (
	"bytes"
	"compress/gzip"
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
)

// TestCompressDropsStaleContentLength mencegah regresi: sebuah handler di
// belakang Compress (misalnya reverse proxy yang menyalin header upstream apa
// adanya) bisa menulis Content-Length untuk badan ASLI sebelum di-gzip. Bila
// header itu tidak dibuang, klien menerima Content-Length yang tidak cocok
// dengan jumlah byte gzip yang sebenarnya dikirim dan menolak responsnya.
// Badan dibuat di atas 1 KiB supaya memang dikompres.
func TestCompressDropsStaleContentLength(t *testing.T) {
	body := []byte(strings.Repeat(`{"hello":"world, ini badan yang cukup panjang supaya gzip benar-benar mengubah ukurannya"}`, 16))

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

func compressRequest(h http.Handler, acceptEncoding string) *httptest.ResponseRecorder {
	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	if acceptEncoding != "" {
		req.Header.Set("Accept-Encoding", acceptEncoding)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

// TestCompressBadanKecilTetapPolos memastikan badan di bawah 1 KiB keluar tanpa gzip.
func TestCompressBadanKecilTetapPolos(t *testing.T) {
	body := strings.Repeat("a", 500)
	h := Compress(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(body))
	}))

	rec := compressRequest(h, "gzip")
	if ce := rec.Header().Get("Content-Encoding"); ce != "" {
		t.Fatalf("badan 500 byte tidak boleh dikompres, Content-Encoding = %q", ce)
	}
	if rec.Body.String() != body {
		t.Fatalf("badan polos berubah")
	}
}

// TestCompressBadanBesarDigzipDanBisaDibaca memastikan badan di atas 1 KiB di-gzip
// dan Content-Length tidak tersisa.
func TestCompressBadanBesarDigzipDanBisaDibaca(t *testing.T) {
	body := strings.Repeat(`{"nama":"selaras"}`, 200)
	h := Compress(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(body))
	}))

	rec := compressRequest(h, "gzip")
	if ce := rec.Header().Get("Content-Encoding"); ce != "gzip" {
		t.Fatalf("Content-Encoding = %q, mau gzip", ce)
	}
	if cl := rec.Header().Get("Content-Length"); cl != "" {
		t.Fatalf("Content-Length harus kosong setelah dikompres, masih %q", cl)
	}
	gr, err := gzip.NewReader(rec.Body)
	if err != nil {
		t.Fatalf("badan harus gzip valid: %v", err)
	}
	got, err := io.ReadAll(gr)
	if err != nil {
		t.Fatalf("gagal mengurai gzip: %v", err)
	}
	if string(got) != body {
		t.Fatalf("badan setelah dekompresi tidak sama dengan aslinya")
	}
}

// TestCompressTidakMenggzipUlangResponsBerEncoding memastikan respons yang sudah
// membawa Content-Encoding (misalnya dari core lewat proxy) lewat apa adanya.
func TestCompressTidakMenggzipUlangResponsBerEncoding(t *testing.T) {
	payload := bytes.Repeat([]byte{0x1f, 0x8b, 0x08, 0x00}, 800)
	h := Compress(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Encoding", "gzip")
		_, _ = w.Write(payload)
	}))

	rec := compressRequest(h, "gzip")
	if n := len(rec.Header().Values("Content-Encoding")); n != 1 {
		t.Fatalf("Content-Encoding harus tepat satu, ada %d", n)
	}
	if !bytes.Equal(rec.Body.Bytes(), payload) {
		t.Fatalf("badan yang sudah ber-Content-Encoding harus lewat apa adanya")
	}
}

// TestCompressTanpaAcceptEncoding memastikan klien tanpa dukungan gzip menerima badan polos.
func TestCompressTanpaAcceptEncoding(t *testing.T) {
	body := strings.Repeat("b", 3000)
	h := Compress(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(body))
	}))

	rec := compressRequest(h, "")
	if ce := rec.Header().Get("Content-Encoding"); ce != "" {
		t.Fatalf("tanpa Accept-Encoding tidak boleh ada Content-Encoding, ada %q", ce)
	}
	if rec.Body.String() != body {
		t.Fatalf("badan polos berubah")
	}
}

// TestCompressMelewatiStatus204Dan304 memastikan status tanpa badan tidak dikompres.
func TestCompressMelewatiStatus204Dan304(t *testing.T) {
	for _, status := range []int{http.StatusNoContent, http.StatusNotModified} {
		h := Compress(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			w.Header().Set("ETag", `"v1"`)
			w.WriteHeader(status)
		}))

		rec := compressRequest(h, "gzip")
		if rec.Code != status {
			t.Fatalf("status = %d, mau %d", rec.Code, status)
		}
		if ce := rec.Header().Get("Content-Encoding"); ce != "" {
			t.Fatalf("status %d tidak boleh dikompres, Content-Encoding = %q", status, ce)
		}
	}
}

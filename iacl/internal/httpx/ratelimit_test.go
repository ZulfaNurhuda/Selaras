package httpx

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
)

// rlDo mengirim satu permintaan dari RemoteAddr tertentu dan mengembalikan statusnya.
func rlDo(h http.Handler, ip, auth string) *httptest.ResponseRecorder {
	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	req.RemoteAddr = ip
	if auth != "" {
		req.Header.Set("Authorization", auth)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func rlOK(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) }

// TestRateLimitTokenAcakTetapKenaLangitLangitIP memastikan penyerang yang mengganti
// token acak dari satu IP tidak bisa mendapat ember baru terus. Langit-langit IP
// yang menghitung semuanya.
func TestRateLimitTokenAcakTetapKenaLangitLangitIP(t *testing.T) {
	byUser, byIP, ceiling := NewLimiter(1000), NewLimiter(1000), NewLimiter(20)
	defer byUser.Close()
	defer byIP.Close()
	defer ceiling.Close()
	h := RateLimit(byUser, byIP, ceiling, nil)(http.HandlerFunc(rlOK))

	ok, limited := 0, 0
	var retry string
	for i := range 10 {
		rec := rlDo(h, "203.0.113.9:1", fmt.Sprintf("Bearer token-acak-%d", i))
		switch rec.Code {
		case http.StatusOK:
			ok++
		case http.StatusTooManyRequests:
			limited++
			retry = rec.Header().Get("Retry-After")
		}
	}
	if ok != 5 {
		t.Fatalf("jumlah 200 = %d, mau 5 (burst langit-langit IP)", ok)
	}
	if limited != 5 {
		t.Fatalf("jumlah 429 = %d, mau 5", limited)
	}
	if retry != "5" {
		t.Fatalf("Retry-After = %q, mau \"5\"", retry)
	}
}

// TestRateLimitPenggunaBerbedaSatuNATTidakSalingMemblokDiBawahCeiling memastikan dua
// pengguna sah di balik NAT yang sama tidak saling memblok selama masih di bawah
// langit-langit IP.
func TestRateLimitPenggunaBerbedaSatuNATTidakSalingMemblokDiBawahCeiling(t *testing.T) {
	byUser, byIP, ceiling := NewLimiter(20), NewLimiter(20), NewLimiter(1200)
	defer byUser.Close()
	defer byIP.Close()
	defer ceiling.Close()
	h := RateLimit(byUser, byIP, ceiling, nil)(http.HandlerFunc(rlOK))

	for i := range 3 {
		for _, tok := range []string{"Bearer pengguna-a", "Bearer pengguna-b"} {
			if rec := rlDo(h, "203.0.113.9:1", tok); rec.Code != http.StatusOK {
				t.Fatalf("permintaan %d dengan %s = %d, mau 200", i, tok, rec.Code)
			}
		}
	}
}

// TestRateLimitAnonimTetapDibatasiIP memastikan permintaan tanpa Authorization tetap
// memakai batas IP anonim seperti sebelumnya.
func TestRateLimitAnonimTetapDibatasiIP(t *testing.T) {
	byUser, byIP, ceiling := NewLimiter(1000), NewLimiter(20), NewLimiter(1200)
	defer byUser.Close()
	defer byIP.Close()
	defer ceiling.Close()
	h := RateLimit(byUser, byIP, ceiling, nil)(http.HandlerFunc(rlOK))

	for i := range 5 {
		if rec := rlDo(h, "203.0.113.9:1", ""); rec.Code != http.StatusOK {
			t.Fatalf("anonim ke-%d = %d, mau 200", i+1, rec.Code)
		}
	}
	rec := rlDo(h, "203.0.113.9:1", "")
	if rec.Code != http.StatusTooManyRequests || rec.Header().Get("Retry-After") != "5" {
		t.Fatalf("anonim ke-6 = %d (Retry-After %q), mau 429 dengan 5", rec.Code, rec.Header().Get("Retry-After"))
	}
}

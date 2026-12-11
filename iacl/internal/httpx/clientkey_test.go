package httpx

import (
	"context"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"testing"
)

// Vektor tetap: rahasia 32 byte nol dan kunci 203.0.113.9 harus menghasilkan tanda
// tangan yang sama di IL dan di core. Jangan diubah tanpa mengubah keduanya.
var (
	vectorSecret = make([]byte, 32)
	vectorKey    = "203.0.113.9"
	vectorSig    = "rrqJOT0nylWRlxOdOuSw_-pNpY-yVJwjnjtMf1rDxFA"
)

func TestSignClientKeyKonsistenGoDanIL(t *testing.T) {
	if got := SignClientKey(vectorSecret, vectorKey); got != vectorSig {
		t.Fatalf("SignClientKey = %q, mau %q", got, vectorSig)
	}
}

func TestClientKeyIPv4ApaAdanya(t *testing.T) {
	r := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	r.RemoteAddr = "203.0.113.9:4321"
	if got := ClientKey(r, nil); got != vectorKey {
		t.Fatalf("ClientKey = %q, mau %q", got, vectorKey)
	}
}

func TestClientKeyIPv6DipotongKe64(t *testing.T) {
	r := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	r.RemoteAddr = "[2001:db8:1:2:3:4:5:6]:443"
	if got := ClientKey(r, nil); got != "2001:db8:1:2::" {
		t.Fatalf("ClientKey IPv6 = %q, mau 2001:db8:1:2::", got)
	}
}

func TestClientKeyMemakaiCFConnectingIPDariProksiTepercaya(t *testing.T) {
	trusted := []netip.Prefix{netip.MustParsePrefix("127.0.0.0/8")}
	r := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	r.RemoteAddr = "127.0.0.1:5000"
	r.Header.Set("CF-Connecting-IP", vectorKey)
	if got := ClientKey(r, trusted); got != vectorKey {
		t.Fatalf("ClientKey = %q, mau %q dari CF-Connecting-IP", got, vectorKey)
	}
}

func TestClientKeyMengabaikanHeaderDariPemanggilTidakTepercaya(t *testing.T) {
	trusted := []netip.Prefix{netip.MustParsePrefix("127.0.0.0/8")}
	r := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	r.RemoteAddr = "198.51.100.7:1"
	r.Header.Set("CF-Connecting-IP", vectorKey)
	if got := ClientKey(r, trusted); got != "198.51.100.7" {
		t.Fatalf("ClientKey = %q, header palsu seharusnya diabaikan", got)
	}
}

// TestSigningTransportMenandatanganiPermintaanKeCore memastikan kunci klien dari
// middleware sampai ke core sebagai pasangan header yang benar.
func TestSigningTransportMenandatanganiPermintaanKeCore(t *testing.T) {
	var gotKey, gotSig string
	core := httptest.NewServer(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) {
		gotKey = r.Header.Get("X-Client-Key")
		gotSig = r.Header.Get("X-Client-Key-Sig")
	}))
	defer core.Close()

	client := &http.Client{Transport: SigningTransport(nil, vectorSecret)}
	inbound := WithClientKey(nil)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		out, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, core.URL, nil)
		resp, err := client.Do(out)
		if err == nil {
			_ = resp.Body.Close()
		}
		w.WriteHeader(http.StatusOK)
	}))

	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	req.RemoteAddr = vectorKey + ":1"
	inbound.ServeHTTP(httptest.NewRecorder(), req)

	if gotKey != vectorKey || gotSig != vectorSig {
		t.Fatalf("core menerima key=%q sig=%q, mau key=%q sig=%q", gotKey, gotSig, vectorKey, vectorSig)
	}
}

// TestSigningTransportMembuangHeaderPalsu memastikan header kunci yang dikirim
// pemanggil tidak pernah sampai ke core saat fitur aktif.
func TestSigningTransportMembuangHeaderPalsu(t *testing.T) {
	var gotKey, gotSig string
	core := httptest.NewServer(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) {
		gotKey = r.Header.Get("X-Client-Key")
		gotSig = r.Header.Get("X-Client-Key-Sig")
	}))
	defer core.Close()

	client := &http.Client{Transport: SigningTransport(nil, vectorSecret)}
	out, _ := http.NewRequestWithContext(context.Background(), http.MethodGet, core.URL, nil)
	out.Header.Set("X-Client-Key", "10.0.0.1")
	out.Header.Set("X-Client-Key-Sig", "palsu")
	resp, err := client.Do(out)
	if err != nil {
		t.Fatalf("permintaan gagal: %v", err)
	}
	_ = resp.Body.Close()

	if gotKey != "" || gotSig != "" {
		t.Fatalf("header palsu lolos ke core: key=%q sig=%q", gotKey, gotSig)
	}
}

// TestSigningTransportMatiTanpaRahasia memastikan tanpa rahasia tidak ada transport
// khusus, jadi perilaku sama dengan sebelum fitur ini ada.
func TestSigningTransportMatiTanpaRahasia(t *testing.T) {
	if SigningTransport(nil, nil) != nil {
		t.Fatalf("tanpa rahasia, transport harus nil (memakai bawaan)")
	}
}

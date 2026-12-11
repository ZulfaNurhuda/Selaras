// Package token menukar token akses aplikasi (home service) menjadi token untuk
// aud lain lewat core sendiri, dan menyimpan hasilnya di cache sebentar supaya
// permintaan berurutan dari pengguna yang sama tidak menukar ulang setiap kali.
package token

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"
)

type cachedToken struct {
	accessToken string
	expiresAt   time.Time
}

// Exchanger menukar token pengguna di layanan inti.
type Exchanger struct {
	coreBaseURL string
	http        *http.Client

	mu    sync.Mutex
	cache map[string]cachedToken
}

// NewExchanger membuat penukar token. rt dipakai sebagai transport (nil berarti bawaan).
func NewExchanger(coreBaseURL string, timeout time.Duration, rt http.RoundTripper) *Exchanger {
	return &Exchanger{coreBaseURL: coreBaseURL, http: &http.Client{Timeout: timeout, Transport: rt}, cache: map[string]cachedToken{}}
}

// Exchange menukar appToken (Bearer milik pengguna untuk home service) menjadi
// token untuk aud dan scope yang diminta. Kunci cache memakai hash token, bukan
// token itu sendiri, supaya token mentah tidak pernah tersimpan di memori lebih
// lama dari yang perlu.
func (e *Exchanger) Exchange(ctx context.Context, appToken, aud, scope string) (string, error) {
	sum := sha256.Sum256([]byte(appToken))
	key := hex.EncodeToString(sum[:]) + "|" + aud + "|" + scope

	e.mu.Lock()
	if c, ok := e.cache[key]; ok && time.Now().Before(c.expiresAt) {
		e.mu.Unlock()
		return c.accessToken, nil
	}
	e.mu.Unlock()

	body, _ := json.Marshal(map[string]string{"aud": aud, "scope": scope})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, e.coreBaseURL+"/auth/token/exchange", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+appToken)
	resp, err := e.http.Do(req)
	if err != nil {
		return "", err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("token exchange status %d", resp.StatusCode)
	}
	var out struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return "", err
	}

	e.mu.Lock()
	// Kadaluwarsa dipercepat 30 detik supaya token tidak dipakai tepat di ambang
	// kedaluwarsanya saat sampai ke upstream (latensi jaringan ke upstream).
	e.cache[key] = cachedToken{accessToken: out.AccessToken, expiresAt: time.Now().Add(time.Duration(out.ExpiresIn)*time.Second - 30*time.Second)}
	e.mu.Unlock()
	return out.AccessToken, nil
}

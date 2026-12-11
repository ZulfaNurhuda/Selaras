// Package home adalah adapter ke service inti milik konteks sendiri, dipakai
// oleh operasi orchestrated yang perlu membaca atau menulis data Health sendiri
// sambil juga memanggil upstream lain. Adapter ini hanya meneruskan, tidak ada
// penerjemahan model karena model inti memang milik kita sendiri.
package home

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"time"
)

// ErrNotFound menandai data yang tidak ditemukan.
var ErrNotFound = errors.New("tidak ditemukan")

// Client adalah klien HTTP layanan upstream.
type Client struct {
	baseURL string
	http    *http.Client
}

// NewClient membuat klien upstream. rt dipakai sebagai transport (nil berarti bawaan),
// biasanya httpx.SigningTransport supaya kunci klien ikut ditandatangani.
func NewClient(baseURL string, timeout time.Duration, rt http.RoundTripper) *Client {
	return &Client{baseURL: baseURL, http: &http.Client{Timeout: timeout, Transport: rt}}
}

func (c *Client) request(ctx context.Context, method, path string, bearerToken string, body any) (*http.Response, error) {
	var reader *bytes.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		reader = bytes.NewReader(b)
	} else {
		reader = bytes.NewReader(nil)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.baseURL+path, reader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if bearerToken != "" {
		req.Header.Set("Authorization", "Bearer "+bearerToken)
	}
	return c.http.Do(req)
}

// Bookmark adalah destinasi yang ditandai pengguna.
type Bookmark struct {
	ID        string `json:"id"`
	Source    string `json:"source"`
	Ref       string `json:"ref"`
	CreatedAt string `json:"created_at"`
}

// ListBookmarks mengambil penanda milik pengguna.
func (c *Client) ListBookmarks(ctx context.Context, bearerToken string) ([]Bookmark, error) {
	resp, err := c.request(ctx, http.MethodGet, "/bookmarks", bearerToken, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("core status %d", resp.StatusCode)
	}
	var out struct {
		Items []Bookmark `json:"items"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return nil, err
	}
	return out.Items, nil
}

// VisitReadiness mengembalikan badan mentah /me/visit-readiness sebagai map,
// karena bentuknya kompleks dan sudah final di sisi Health sendiri (tidak perlu
// diterjemahkan ulang, cukup diteruskan).
func (c *Client) VisitReadiness(ctx context.Context, bearerToken string, lat, lon float64, date, activity string) (map[string]any, error) {
	q := url.Values{"lat": {fmt.Sprintf("%f", lat)}, "lon": {fmt.Sprintf("%f", lon)}}
	if date != "" {
		q.Set("date", date)
	}
	if activity != "" {
		q.Set("activity", activity)
	}
	resp, err := c.request(ctx, http.MethodGet, "/me/visit-readiness?"+q.Encode(), bearerToken, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("core status %d", resp.StatusCode)
	}
	var out map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return nil, err
	}
	return out, nil
}

// SaveQuizResult menyimpan hasil kuis.
func (c *Client) SaveQuizResult(ctx context.Context, bearerToken, topicID string, score, total int, attemptRef string) error {
	resp, err := c.request(ctx, http.MethodPost, "/literacy/results", bearerToken, map[string]any{
		"topic_id": topicID, "score": score, "total": total, "attempt_ref": attemptRef,
	})
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
		return fmt.Errorf("core status %d", resp.StatusCode)
	}
	return nil
}

// DeleteMe menghapus akun pengguna.
func (c *Client) DeleteMe(ctx context.Context, bearerToken string) error {
	resp, err := c.request(ctx, http.MethodDelete, "/me", bearerToken, nil)
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusNoContent {
		return fmt.Errorf("core status %d", resp.StatusCode)
	}
	return nil
}

// Topic mengambil judul dan isi satu topik, bahan pembuatan kuisnya.
func (c *Client) Topic(ctx context.Context, id string) (title, body string, err error) {
	resp, err := c.request(ctx, http.MethodGet, "/health-topics/"+url.PathEscape(id), "", nil)
	if err != nil {
		return "", "", err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode == http.StatusNotFound {
		return "", "", ErrNotFound
	}
	if resp.StatusCode != http.StatusOK {
		return "", "", fmt.Errorf("core status %d", resp.StatusCode)
	}
	var out struct {
		Title  string `json:"title"`
		BodyMD string `json:"body_md"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return "", "", err
	}
	return out.Title, out.BodyMD, nil
}

// Package education adalah lapisan anti-korupsi ke konteks Education: percobaan
// kuis mereka diterjemahkan menjadi "hasil literasi" milik konteks sendiri.
package education

import (
	"bytes"
	"context"
	"crypto/sha1" //nolint:gosec // G505: hanya untuk kunci cache, bukan keamanan
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"time"

	"github.com/sony/gobreaker/v2"

	"github.com/zulfanurhuda/selaras-il/internal/breaker"
)

// ErrNotFound menandai data yang tidak ditemukan.
var ErrNotFound = errors.New("tidak ditemukan")

// ErrConflict menandai data yang bentrok.
var ErrConflict = errors.New("konflik")

// ErrUnprocessable menandai permintaan yang tidak bisa diproses.
var ErrUnprocessable = errors.New("tidak bisa diproses")

// Client adalah klien HTTP layanan upstream.
type Client struct {
	baseURL string
	apiKey  string
	http    *http.Client
	cb      *gobreaker.CircuitBreaker[any]

	quizCount      int
	quizDifficulty string
}

// NewClient membuat klien upstream.
func NewClient(baseURL, apiKey string) *Client {
	return &Client{baseURL: baseURL, apiKey: apiKey, http: &http.Client{Timeout: 8 * time.Second}, cb: breaker.New("education")}
}

// Configure mengatur batas waktu dan bentuk kuis yang diminta.
func (c *Client) Configure(timeout time.Duration, quizCount int, quizDifficulty string) {
	c.http.Timeout, c.quizCount, c.quizDifficulty = timeout, quizCount, quizDifficulty
}

// QuizRef merujuk kuis di layanan kuis.
type QuizRef struct {
	QuizID        string
	Title         string
	QuestionCount int
	Version       int
}

type quizItem struct {
	ID            string `json:"id"`
	Status        string `json:"status"`
	Title         string `json:"title"`
	QuestionCount int    `json:"question_count"`
	Version       int    `json:"version"`
}

// ErrPreparing berarti kuis sedang dibuat, coba lagi sebentar.
var ErrPreparing = errors.New("kuis sedang disiapkan")

const maxMaterialChars = 50_000

// EnsureQuiz meminta kuis untuk materi ini dan membuatnya bila belum ada.
// Kunci idempoten memuat hash materi, jadi materi yang sama tidak dibuat dua
// kali. Kuis gagal dicoba ulang dua kali dengan kunci baru.
func (c *Client) EnsureQuiz(ctx context.Context, clientRef, title, material string) (QuizRef, error) {
	if r := []rune(material); len(r) > maxMaterialChars {
		material = string(r[:maxMaterialChars])
	}
	if r := []rune("Kuis " + title); len(r) > 120 {
		title = string(r[:120])
	} else {
		title = string(r)
	}
	key := fmt.Sprintf("%s:%x", clientRef, sha1.Sum([]byte(material)))[:len(clientRef)+9] //nolint:gosec // G401: hanya untuk kunci cache, bukan keamanan
	// "pending" bukan kegagalan, jadi dikembalikan sebagai nilai agar pemutus
	// sirkuit tidak terbuka karena pengecekan berulang.
	quiz, err := breaker.Do(c.cb, func() (QuizRef, error) {
		for _, suffix := range []string{"", ":retry1", ":retry2"} {
			body, _ := json.Marshal(map[string]any{
				"title": title, "material": material, "question_count": c.quizCount, "difficulty": c.quizDifficulty,
				"client_ref": clientRef, "idempotency_key": key + suffix, "visibility": "unlisted",
			})
			req, err := c.newRequest(ctx, http.MethodPost, "/quizzes", bytes.NewReader(body), "")
			if err != nil {
				return QuizRef{}, err
			}
			var made quizItem
			if err := c.do(req, &made); err != nil {
				return QuizRef{}, err
			}
			req, err = c.newRequest(ctx, http.MethodGet, "/quizzes/"+url.PathEscape(made.ID), nil, "")
			if err != nil {
				return QuizRef{}, err
			}
			var q quizItem
			if err := c.do(req, &q); err != nil {
				return QuizRef{}, err
			}
			switch q.Status {
			case "completed":
				return QuizRef{QuizID: q.ID, Title: q.Title, QuestionCount: q.QuestionCount, Version: q.Version}, nil
			case "pending":
				return QuizRef{}, nil
			}
		}
		return QuizRef{}, errors.New("pembuatan kuis gagal berulang")
	})
	if err == nil && quiz.QuizID == "" {
		return QuizRef{}, ErrPreparing
	}
	return quiz, err
}

// Question adalah satu soal kuis.
type Question struct {
	ID      string   `json:"id"`
	Text    string   `json:"text"`
	Options []string `json:"options"`
}

// AttemptStart adalah hasil memulai percobaan.
type AttemptStart struct {
	AttemptID string     `json:"attempt_id"`
	QuizID    string     `json:"quiz_id"`
	Questions []Question `json:"questions"`
	ExpiresAt string     `json:"expires_at"`
}

// StartAttempt memulai percobaan atas nama pengguna. bearerToken adalah token
// hasil tukar (aud education-core, scope quiz:attempt), bukan token aplikasi.
func (c *Client) StartAttempt(ctx context.Context, bearerToken, quizID string) (AttemptStart, error) {
	return breaker.Do(c.cb, func() (AttemptStart, error) {
		body, _ := json.Marshal(map[string]string{"quiz_id": quizID})
		req, err := c.newRequest(ctx, http.MethodPost, "/attempts", bytes.NewReader(body), bearerToken)
		if err != nil {
			return AttemptStart{}, err
		}
		var out AttemptStart
		if err := c.do(req, &out); err != nil {
			return AttemptStart{}, err
		}
		return out, nil
	})
}

// AnswerIn adalah satu jawaban peserta.
type AnswerIn struct {
	QuestionID  string `json:"question_id"`
	OptionIndex int    `json:"option_index"`
}

// ReviewItem adalah pembahasan satu soal.
type ReviewItem struct {
	QuestionID   string `json:"question_id"`
	ChosenIndex  int    `json:"chosen_index"`
	CorrectIndex int    `json:"correct_index"`
	Explanation  string `json:"explanation"`
}

// SubmitResult adalah hasil pengiriman jawaban.
type SubmitResult struct {
	Score  int          `json:"score"`
	Total  int          `json:"total"`
	Review []ReviewItem `json:"review"`
}

// SubmitAttempt mengirim jawaban percobaan.
func (c *Client) SubmitAttempt(ctx context.Context, bearerToken, attemptID string, answers []AnswerIn) (SubmitResult, error) {
	return breaker.Do(c.cb, func() (SubmitResult, error) {
		body, _ := json.Marshal(map[string]any{"answers": answers})
		req, err := c.newRequest(ctx, http.MethodPost, "/attempts/"+url.PathEscape(attemptID)+"/submit", bytes.NewReader(body), bearerToken)
		if err != nil {
			return SubmitResult{}, err
		}
		var out SubmitResult
		if err := c.do(req, &out); err != nil {
			return SubmitResult{}, err
		}
		return out, nil
	})
}

// DeleteParticipant menghapus data peserta di Education. 404 dianggap berhasil
// (idempoten): tidak ada data yang perlu dihapus.
func (c *Client) DeleteParticipant(ctx context.Context, bearerToken string) error {
	_, err := breaker.Do(c.cb, func() (struct{}, error) {
		req, err := c.newRequest(ctx, http.MethodDelete, "/participants/me", nil, bearerToken)
		if err != nil {
			return struct{}{}, err
		}
		if err := c.do(req, nil); err != nil && !errors.Is(err, ErrNotFound) {
			return struct{}{}, err
		}
		return struct{}{}, nil
	})
	return err
}

func (c *Client) newRequest(ctx context.Context, method, path string, body *bytes.Reader, bearerToken string) (*http.Request, error) {
	var b *bytes.Reader
	if body != nil {
		b = body
	} else {
		b = bytes.NewReader(nil)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.baseURL+path, b)
	if err != nil {
		return nil, err
	}
	if c.apiKey != "" {
		req.Header.Set("X-API-Key", c.apiKey)
	}
	if bearerToken != "" {
		req.Header.Set("Authorization", "Bearer "+bearerToken)
	}
	req.Header.Set("Content-Type", "application/json")
	return req, nil
}

func (c *Client) do(req *http.Request, out any) error {
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()
	switch resp.StatusCode {
	case http.StatusOK, http.StatusCreated, http.StatusAccepted, http.StatusNoContent:
		if out == nil || resp.StatusCode == http.StatusNoContent {
			return nil
		}
		return json.NewDecoder(resp.Body).Decode(out)
	case http.StatusNotFound:
		return ErrNotFound
	case http.StatusConflict:
		return ErrConflict
	case http.StatusUnprocessableEntity:
		return ErrUnprocessable
	default:
		return fmt.Errorf("education status %d", resp.StatusCode)
	}
}

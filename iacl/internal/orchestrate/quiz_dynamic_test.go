package orchestrate

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// quizStub meniru Education: setiap idempotency_key baru mendapat status
// berikutnya dari statuses, kunci yang sama mengembalikan kuis yang sama.
func quizStub(t *testing.T, postStatus int, statuses []string, keys *[]string) *httptest.Server {
	t.Helper()
	byKey := map[string]int{}
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == "POST" && r.URL.Path == "/quizzes":
			if postStatus != 0 {
				w.WriteHeader(postStatus)
				return
			}
			var in map[string]any
			_ = json.NewDecoder(r.Body).Decode(&in)
			key, _ := in["idempotency_key"].(string)
			n, ok := byKey[key]
			if !ok {
				n = len(byKey)
				byKey[key] = n
				*keys = append(*keys, key)
			}
			w.WriteHeader(http.StatusAccepted)
			_ = json.NewEncoder(w).Encode(map[string]any{"id": "qz_" + string(rune('0'+n))}) //nolint:gosec // G115: nilainya kecil dan terbatas
		case r.Method == "GET" && strings.HasPrefix(r.URL.Path, "/quizzes/"):
			n := int(r.URL.Path[len(r.URL.Path)-1] - '0')
			_ = json.NewEncoder(w).Encode(map[string]any{
				"id": "qz_" + string(rune('0'+n)), "status": statuses[min(n, len(statuses)-1)], //nolint:gosec // G115: nilainya kecil dan terbatas
				"title": "Kuis Tidur", "question_count": 5, "version": 1,
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestTopicQuizOnDemand(t *testing.T) {
	cases := []struct {
		name, slug string
		postStatus int
		statuses   []string
		code, keys int
		body       string
	}{
		{"selesai", "tidur", 0, []string{"completed"}, 200, 1, `"quiz_id":"qz_0"`},
		{"sedang dibuat", "tidur", 0, []string{"pending"}, 202, 1, `"status":"preparing"`},
		{"gagal lalu retry", "tidur", 0, []string{"failed", "completed"}, 200, 2, `"quiz_id":"qz_1"`},
		{"gagal tiga kali", "tidur", 0, []string{"failed"}, 503, 3, "Kuis belum tersedia"},
		{"kena batas", "tidur", 429, nil, 503, 0, "Kuis belum tersedia"},
		{"topik tidak ada", "hilang", 0, []string{"completed"}, 404, 0, "Kuis belum tersedia"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var keys []string
			m := testModule(t, fakeCore(t), fakeTourism(t, false), quizStub(t, c.postStatus, c.statuses, &keys))
			req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
			req.SetPathValue("slug", c.slug)
			rec := httptest.NewRecorder()
			m.HandleTopicQuiz(rec, req)
			if rec.Code != c.code || len(keys) != c.keys || !strings.Contains(rec.Body.String(), c.body) {
				t.Fatalf("status %d (mau %d), kunci %v, badan %s", rec.Code, c.code, keys, rec.Body)
			}
			if c.keys > 0 && !strings.HasPrefix(keys[0], "topic:tidur:") {
				t.Fatalf("kunci idempoten: %v", keys)
			}
			if c.keys == 3 && !strings.HasSuffix(keys[2], ":retry2") {
				t.Fatalf("akhiran retry: %v", keys)
			}
		})
	}
}

// Banyak pengecekan saat kuis masih dibuat tidak boleh membuka pemutus sirkuit.
func TestTopicQuizPollingDoesNotTripBreaker(t *testing.T) {
	var keys []string
	m := testModule(t, fakeCore(t), fakeTourism(t, false), quizStub(t, 0, []string{"pending"}, &keys))
	for i := range 12 {
		req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
		req.SetPathValue("slug", "tidur")
		rec := httptest.NewRecorder()
		m.HandleTopicQuiz(rec, req)
		if rec.Code != http.StatusAccepted {
			t.Fatalf("pengecekan ke-%d: status %d", i+1, rec.Code)
		}
	}
}

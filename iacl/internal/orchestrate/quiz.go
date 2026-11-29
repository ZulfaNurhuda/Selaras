package orchestrate

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/zulfanurhuda/selaras-il/internal/httpx"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/education"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/home"
)

const scopeQuizAttempt = "quiz:attempt"
const scopeParticipantDelete = "participant:delete"

// HandleTopicQuiz adalah O-4: kuis satu topik, dibuat saat pertama dibuka.
func (m *Module) HandleTopicQuiz(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	ref := "topic:" + slug
	quiz, _, err := m.quizCache.Get(ref, func() (education.QuizRef, error) {
		title, body, err := m.home.Topic(r.Context(), slug)
		if err != nil {
			return education.QuizRef{}, err
		}
		return m.education.EnsureQuiz(r.Context(), ref, title, body)
	})
	switch {
	case errors.Is(err, home.ErrNotFound):
		httpx.WriteError(w, http.StatusNotFound, "not_found", "Kuis belum tersedia")
		return
	case errors.Is(err, education.ErrPreparing):
		httpx.WriteJSON(w, http.StatusAccepted, map[string]any{"status": "preparing"})
		return
	case err != nil:
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Kuis belum tersedia")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"quiz_id": quiz.QuizID, "title": quiz.Title, "question_count": quiz.QuestionCount, "version": quiz.Version,
	})
}

type startAttemptReq struct {
	QuizID string `json:"quiz_id"`
}

// HandleStartQuizAttempt adalah O-5: menukar token untuk Education lalu
// memulai percobaan atas nama pengguna.
func (m *Module) HandleStartQuizAttempt(w http.ResponseWriter, r *http.Request) {
	var req startAttemptReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_request", "Badan permintaan tidak valid")
		return
	}
	appToken := bearerFrom(r)
	eduToken, err := m.exchanger.Exchange(r.Context(), appToken, m.educationAud, scopeQuizAttempt)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Sesi tidak valid, silakan masuk kembali")
		return
	}
	attempt, err := m.education.StartAttempt(r.Context(), eduToken, req.QuizID)
	switch {
	case errors.Is(err, education.ErrConflict):
		httpx.WriteError(w, http.StatusConflict, "conflict", "Kuis belum selesai dibuat")
	case err != nil:
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Tidak bisa memulai kuis")
	default:
		httpx.WriteJSON(w, http.StatusCreated, attempt)
	}
}

type submitAttemptReq struct {
	TopicSlug string               `json:"topic_slug"`
	Answers   []education.AnswerIn `json:"answers"`
}

// HandleSubmitQuizAttempt adalah O-6: kirim jawaban ke Education, lalu simpan
// hasilnya di Health sendiri. Kegagalan menyimpan hasil TIDAK membuat
// keseluruhan permintaan gagal, karena peserta sudah selesai mengerjakan dan
// berhak tahu skornya; penyimpanan bisa diulang lewat passthrough biasa.
func (m *Module) HandleSubmitQuizAttempt(w http.ResponseWriter, r *http.Request) {
	attemptID := r.PathValue("id")
	var req submitAttemptReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_request", "Badan permintaan tidak valid")
		return
	}
	appToken := bearerFrom(r)
	eduToken, err := m.exchanger.Exchange(r.Context(), appToken, m.educationAud, scopeQuizAttempt)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Sesi tidak valid, silakan masuk kembali")
		return
	}
	result, err := m.education.SubmitAttempt(r.Context(), eduToken, attemptID, req.Answers)
	switch {
	case errors.Is(err, education.ErrConflict):
		httpx.WriteError(w, http.StatusConflict, "conflict", "Percobaan sudah dikirim atau kedaluwarsa")
		return
	case errors.Is(err, education.ErrUnprocessable):
		httpx.WriteError(w, http.StatusUnprocessableEntity, "unprocessable", "Belum semua soal terjawab")
		return
	case err != nil:
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Tidak bisa mengirim jawaban, coba lagi")
		return
	}

	saved := true
	var unavailable []string
	if saveErr := m.home.SaveQuizResult(r.Context(), appToken, req.TopicSlug, result.Score, result.Total, attemptID); saveErr != nil {
		saved = false
		unavailable = append(unavailable, "health")
	}
	writeEnvelope(w, http.StatusOK, map[string]any{
		"score": result.Score, "total": result.Total, "review": result.Review, "saved": saved,
	}, unavailable, false)
}

// HandleDeleteAccount adalah O-7: urutan hapus akun lintas konteks. Bila
// langkah Education gagal (bukan "sudah tidak ada"), proses berhenti dan akun
// TIDAK dihapus, supaya tidak ada data peserta yang tertinggal di Education
// sementara akun Health sudah lenyap.
func (m *Module) HandleDeleteAccount(w http.ResponseWriter, r *http.Request) {
	appToken := bearerFrom(r)
	eduToken, err := m.exchanger.Exchange(r.Context(), appToken, m.educationAud, scopeParticipantDelete)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Sesi tidak valid, silakan masuk kembali")
		return
	}
	if err := m.education.DeleteParticipant(r.Context(), eduToken); err != nil {
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable",
			"Akun belum dihapus karena layanan kuis tidak tersedia. Coba lagi nanti.")
		return
	}
	if err := m.home.DeleteMe(r.Context(), appToken); err != nil {
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Gagal menghapus akun, coba lagi")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

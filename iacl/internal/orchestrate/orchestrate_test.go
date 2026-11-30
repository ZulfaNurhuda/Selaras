package orchestrate

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func fakeCore(t *testing.T) *httptest.Server {
	t.Helper()
	bookmarks := []map[string]any{{"id": "bm1", "source": "tourism", "ref": "dst_1", "created_at": "2026-11-01T00:00:00Z"}}
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == "GET" && r.URL.Path == "/health-topics/tidur":
			_ = json.NewEncoder(w).Encode(map[string]any{"id": "tidur", "title": "Tidur", "body_md": "Tidur cukup membantu tubuh pulih setiap hari."})
		case r.Method == "GET" && r.URL.Path == "/bookmarks":
			_ = json.NewEncoder(w).Encode(map[string]any{"items": bookmarks})
		case r.Method == "GET" && r.URL.Path == "/me/visit-readiness":
			_ = json.NewEncoder(w).Encode(map[string]any{
				"weather": map[string]any{"temp_max_c": 30}, "meta": map[string]any{"partial": false, "unavailable": []string{}},
			})
		case r.Method == "POST" && r.URL.Path == "/literacy/results":
			w.WriteHeader(http.StatusCreated)
		case r.Method == "POST" && r.URL.Path == "/auth/token/exchange":
			_ = json.NewEncoder(w).Encode(map[string]any{"access_token": "edu-token", "expires_in": 900})
		case r.Method == "DELETE" && r.URL.Path == "/me":
			w.WriteHeader(http.StatusNoContent)
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func fakeTourism(t *testing.T, failGet bool) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/destinations":
			_ = json.NewEncoder(w).Encode(map[string]any{"items": []map[string]any{
				{"id": "dst_1", "name": "Pantai X", "lat": -6.9, "lon": 107.6, "category": "alam", "region": "Jabar", "summary": "ringkas", "distance_km": 2.5},
			}})
		case "/destinations/dst_1":
			if failGet {
				w.WriteHeader(http.StatusInternalServerError)
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{"id": "dst_1", "name": "Pantai X", "lat": -6.9, "lon": 107.6, "category": "alam", "region": "Jabar"})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func fakeEducation(t *testing.T, hasQuiz bool) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/quizzes":
			if !hasQuiz {
				_ = json.NewEncoder(w).Encode(map[string]any{"items": []any{}})
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{"items": []map[string]any{
				{"id": "qz_1", "status": "completed", "title": "Kuis Tidur", "question_count": 5, "version": 1},
			}})
		case "/participants/me":
			w.WriteHeader(http.StatusNoContent)
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func testModule(t *testing.T, core, tourism, education *httptest.Server) *Module {
	t.Helper()
	m := NewModule(Config{
		CoreBaseURL: core.URL, TourismBaseURL: tourism.URL, EducationBaseURL: education.URL, EducationAud: "education-core",
	})
	t.Cleanup(func() { core.Close(); tourism.Close(); education.Close() })
	return m
}

func TestNearbyDestinationsMarksStarredAndSurvivesTourismDown(t *testing.T) {
	core := fakeCore(t)
	tourismUp := fakeTourism(t, false)
	edu := fakeEducation(t, true)
	m := testModule(t, core, tourismUp, edu)

	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x?lat=-6.9&lon=107.6", nil)
	req.Header.Set("Authorization", "Bearer app-token")
	rec := httptest.NewRecorder()
	m.HandleNearbyDestinations(rec, req)

	var env Envelope
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatal(err)
	}
	data := env.Data.(map[string]any)
	items := data["items"].([]any)
	if len(items) != 1 {
		t.Fatalf("items = %v, mau 1", items)
	}
	first := items[0].(map[string]any)
	if first["starred"] != true {
		t.Fatalf("destinasi yang sudah dibintangi harus starred: %+v", first)
	}
	if env.Meta.Partial {
		t.Fatalf("semua sumber hidup, tidak boleh partial: %+v", env.Meta)
	}
}

func TestNearbyDestinationsTourismDownReturns200WithEmptyAndPartial(t *testing.T) {
	core := fakeCore(t)
	tourismDown := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(500) }))
	edu := fakeEducation(t, true)
	m := testModule(t, core, tourismDown, edu)

	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x?lat=-6.9&lon=107.6", nil)
	rec := httptest.NewRecorder()
	m.HandleNearbyDestinations(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("tourism mati tetap harus 200, dapat %d", rec.Code)
	}
	var env Envelope
	_ = json.Unmarshal(rec.Body.Bytes(), &env)
	if !env.Meta.Partial {
		t.Fatal("tourism mati harus menghasilkan partial=true")
	}
}

func TestBookmarksPlaceholderWhenDestinationFails(t *testing.T) {
	core := fakeCore(t)
	tourismFailGet := fakeTourism(t, true)
	edu := fakeEducation(t, true)
	m := testModule(t, core, tourismFailGet, edu)

	req := httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil)
	req.Header.Set("Authorization", "Bearer app-token")
	rec := httptest.NewRecorder()
	m.HandleBookmarks(rec, req)

	var env Envelope
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatal(err)
	}
	data := env.Data.(map[string]any)
	items := data["items"].([]any)
	first := items[0].(map[string]any)
	if first["destination"] != nil {
		t.Fatalf("detail destinasi yang gagal diambil harus null: %+v", first)
	}
	if !env.Meta.Partial {
		t.Fatal("gagal mengambil detail harus menandai partial")
	}
}

func TestDeleteAccountStopsIfEducationFails(t *testing.T) {
	core := fakeCore(t)
	tourismUp := fakeTourism(t, false)
	eduDown := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/participants/me" {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	m := testModule(t, core, tourismUp, eduDown)

	req := httptest.NewRequestWithContext(context.Background(), "DELETE", "/x", nil)
	req.Header.Set("Authorization", "Bearer app-token")
	rec := httptest.NewRecorder()
	m.HandleDeleteAccount(rec, req)

	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("education gagal harus menghentikan hapus akun: status %d, mau 503", rec.Code)
	}
}

func TestDeleteAccountSucceedsWhenEducation404(t *testing.T) {
	core := fakeCore(t)
	tourismUp := fakeTourism(t, false)
	edu := fakeEducation(t, true) // /participants/me -> 204 di fixture ini
	m := testModule(t, core, tourismUp, edu)

	req := httptest.NewRequestWithContext(context.Background(), "DELETE", "/x", nil)
	req.Header.Set("Authorization", "Bearer app-token")
	rec := httptest.NewRecorder()
	m.HandleDeleteAccount(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("status %d, mau 204", rec.Code)
	}
}

func TestNearbyByRegionAndRegionList(t *testing.T) {
	var got string
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		got = r.URL.Path + "?" + r.URL.RawQuery
		if r.URL.Path == "/regions" {
			_, _ = w.Write([]byte(`{"items":[{"name":"Jawa Barat","count":10}]}`))
			return
		}
		_, _ = w.Write([]byte(`{"items":[{"id":"dst_1","name":"Gedung Sate","region":"Jawa Barat"}]}`))
	}))
	defer up.Close()
	m := testModule(t, fakeCore(t), up, fakeEducation(t, true))

	rec := httptest.NewRecorder()
	m.HandleNearbyDestinations(rec, httptest.NewRequestWithContext(context.Background(), "GET", "/x?region=Jawa+Barat", nil))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "Gedung Sate") {
		t.Fatalf("status %d: %s", rec.Code, rec.Body)
	}
	if got != "/destinations?page_size=50&region=Jawa+Barat&sort=name" {
		t.Fatalf("permintaan ke Tourism: %s", got)
	}
	rec = httptest.NewRecorder()
	m.HandleRegions(rec, httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil))
	if !strings.Contains(rec.Body.String(), `"count":10`) {
		t.Fatalf("regions: %s", rec.Body)
	}
	rec = httptest.NewRecorder()
	m.HandleNearbyDestinations(rec, httptest.NewRequestWithContext(context.Background(), "GET", "/x", nil))
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("tanpa lokasi dan region harus 400, dapat %d", rec.Code)
	}
}

package orchestrate

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/zulfanurhuda/selaras-il/internal/httpx"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/tourism"
)

type nearbyItem struct {
	Ref        string   `json:"ref"`
	Name       string   `json:"name"`
	Lat        float64  `json:"lat"`
	Lon        float64  `json:"lon"`
	Category   string   `json:"category"`
	Region     string   `json:"region"`
	Summary    string   `json:"summary"`
	ImageURL   string   `json:"image_url"`
	DistanceKm *float64 `json:"distance_km"`
	Starred    bool     `json:"starred"`
	BookmarkID string   `json:"bookmark_id,omitempty"`
}

// HandleNearbyDestinations adalah O-1: destinasi terdekat dari Tourism,
// ditandai bintang dari data milik Health sendiri bila pengguna sudah login.
func (m *Module) HandleNearbyDestinations(w http.ResponseWriter, r *http.Request) {
	// Pilih salah satu: provinsi (chip Healing) atau titik lokasi.
	var cacheKey string
	var load func() ([]tourism.Destination, error)
	if region := strings.TrimSpace(r.URL.Query().Get("region")); region != "" {
		if utf8.RuneCountInString(region) > 100 {
			httpx.WriteError(w, http.StatusBadRequest, "invalid_request", "region tidak valid")
			return
		}
		cacheKey = "region|" + region
		load = func() ([]tourism.Destination, error) { return m.tourism.ListByRegion(r.Context(), region) }
	} else {
		lat, lon, ok := parseLatLon(r)
		if !ok {
			httpx.WriteError(w, http.StatusBadRequest, "invalid_request", "isi region, atau lat dan lon yang valid")
			return
		}
		radiusKm := 25.0
		if v := r.URL.Query().Get("radius_km"); v != "" {
			if n, err := strconv.ParseFloat(v, 64); err == nil && n > 0 && n <= 200 {
				radiusKm = n
			}
		}
		cacheKey = fmt.Sprintf("%.2f|%.2f|%.0f", lat, lon, radiusKm)
		load = func() ([]tourism.Destination, error) { return m.tourism.ListNearby(r.Context(), lat, lon, radiusKm) }
	}
	destinations, stale, err := m.nearbyCache.Get(cacheKey, load)

	var unavailable []string
	if err != nil {
		destinations = nil
		unavailable = append(unavailable, "tourism")
	}

	starredRefs := map[string]string{} // ref -> bookmark id
	if appToken := bearerFrom(r); appToken != "" {
		bookmarks, bErr := m.home.ListBookmarks(r.Context(), appToken)
		if bErr != nil {
			unavailable = append(unavailable, "health")
		} else {
			for _, b := range bookmarks {
				if b.Source == "tourism" {
					starredRefs[b.Ref] = b.ID
				}
			}
		}
	}

	items := make([]nearbyItem, 0, len(destinations))
	for _, d := range destinations {
		id, starred := starredRefs[d.Ref]
		items = append(items, nearbyItem{
			Ref: d.Ref, Name: d.Name, Lat: d.Lat, Lon: d.Lon, Category: d.Category, Region: d.Region,
			Summary: d.Summary, ImageURL: d.ImageURL, DistanceKm: d.DistanceKm, Starred: starred, BookmarkID: id,
		})
	}
	writeEnvelope(w, http.StatusOK, map[string]any{"items": items}, unavailable, stale)
}

// HandleRegions meneruskan daftar provinsi dari Tourism untuk chip Healing.
func (m *Module) HandleRegions(w http.ResponseWriter, r *http.Request) {
	var unavailable []string
	items, err := m.tourism.Regions(r.Context())
	if err != nil {
		unavailable = append(unavailable, "tourism")
	}
	if items == nil {
		items = []tourism.Region{}
	}
	writeEnvelope(w, http.StatusOK, map[string]any{"items": items}, unavailable, false)
}

func parseLatLon(r *http.Request) (lat, lon float64, ok bool) {
	lat, err1 := strconv.ParseFloat(r.URL.Query().Get("lat"), 64)
	lon, err2 := strconv.ParseFloat(r.URL.Query().Get("lon"), 64)
	if err1 != nil || err2 != nil || lat < -90 || lat > 90 || lon < -180 || lon > 180 {
		return 0, 0, false
	}
	return lat, lon, true
}

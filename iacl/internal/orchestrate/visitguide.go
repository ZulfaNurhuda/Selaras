package orchestrate

import (
	"net/http"

	"github.com/zulfanurhuda/selaras-il/internal/httpx"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/tourism"
)

// HandleVisitGuide adalah O-3: nama resmi destinasi dari Tourism ditempelkan
// ke panduan kunjungan sehat dari Health sendiri. lat/lon petunjuk dari
// aplikasi (hasil daftar yang sudah dimuat) dipakai sebagai cadangan bila
// Tourism tidak terjangkau, supaya panduan kesehatan tetap bisa dihitung.
func (m *Module) HandleVisitGuide(w http.ResponseWriter, r *http.Request) {
	ref := r.PathValue("ref")
	appToken := bearerFrom(r)
	hintLat, hintLon, hasHint := parseLatLon(r)

	dest, _, destErr := m.destCache.Get(ref, func() (tourism.Destination, error) {
		return m.tourism.Get(r.Context(), ref)
	})

	var unavailable []string
	lat, lon := hintLat, hintLon
	var destOut *destinationRefOut
	if destErr != nil {
		if !hasHint {
			httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Lokasi tujuan belum bisa dimuat")
			return
		}
		unavailable = append(unavailable, "tourism")
	} else {
		lat, lon = dest.Lat, dest.Lon
		destOut = &destinationRefOut{Ref: ref, Name: dest.Name, Lat: dest.Lat, Lon: dest.Lon}
	}

	readiness, err := m.home.VisitReadiness(r.Context(), appToken, lat, lon, r.URL.Query().Get("date"), r.URL.Query().Get("activity"))
	if err != nil {
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Panduan kunjungan belum bisa dimuat")
		return
	}
	if metaRaw, ok := readiness["meta"].(map[string]any); ok {
		if ua, ok := metaRaw["unavailable"].([]any); ok {
			for _, v := range ua {
				if s, ok := v.(string); ok {
					unavailable = append(unavailable, s)
				}
			}
		}
	}

	writeEnvelope(w, http.StatusOK, map[string]any{"destination": destOut, "readiness": readiness}, unavailable, false)
}

type destinationRefOut struct {
	Ref  string  `json:"ref"`
	Name string  `json:"name"`
	Lat  float64 `json:"lat"`
	Lon  float64 `json:"lon"`
}

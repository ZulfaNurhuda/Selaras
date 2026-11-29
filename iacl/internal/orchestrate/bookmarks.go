package orchestrate

import (
	"net/http"
	"sync"

	"github.com/zulfanurhuda/selaras-il/internal/httpx"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/tourism"
)

type bookmarkItem struct {
	ID          string          `json:"id"`
	Ref         string          `json:"ref"`
	CreatedAt   string          `json:"created_at"`
	Destination *destinationOut `json:"destination"`
}

type destinationOut struct {
	Name     string  `json:"name"`
	Lat      float64 `json:"lat"`
	Lon      float64 `json:"lon"`
	Category string  `json:"category"`
	Region   string  `json:"region"`
	ImageURL string  `json:"image_url"`
}

const maxBookmarkDetailsPerRequest = 30
const bookmarkDetailConcurrency = 5

// HandleBookmarks adalah O-2: bintang milik pengguna, dilengkapi detail
// destinasi dari Tourism. Destinasi yang gagal diambil tampil sebagai
// placeholder (destination: null), bukan menggagalkan seluruh daftar.
func (m *Module) HandleBookmarks(w http.ResponseWriter, r *http.Request) {
	appToken := bearerFrom(r)
	bookmarks, err := m.home.ListBookmarks(r.Context(), appToken)
	if err != nil {
		httpx.WriteError(w, http.StatusServiceUnavailable, "upstream_unavailable", "Daftar bintang belum tersedia")
		return
	}
	if len(bookmarks) > maxBookmarkDetailsPerRequest {
		bookmarks = bookmarks[:maxBookmarkDetailsPerRequest]
	}

	items := make([]bookmarkItem, len(bookmarks))
	sem := make(chan struct{}, bookmarkDetailConcurrency)
	var wg sync.WaitGroup
	var mu sync.Mutex
	var anyFailed bool

	for i, b := range bookmarks {
		items[i] = bookmarkItem{ID: b.ID, Ref: b.Ref, CreatedAt: b.CreatedAt}
		wg.Add(1)
		sem <- struct{}{}
		go func(idx int, ref string) {
			defer wg.Done()
			defer func() { <-sem }()
			d, _, err := m.destCache.Get(ref, func() (tourism.Destination, error) {
				return m.tourism.Get(r.Context(), ref)
			})
			if err != nil {
				mu.Lock()
				anyFailed = true
				mu.Unlock()
				return
			}
			items[idx].Destination = &destinationOut{
				Name: d.Name, Lat: d.Lat, Lon: d.Lon, Category: d.Category, Region: d.Region, ImageURL: d.ImageURL,
			}
		}(i, b.Ref)
	}
	wg.Wait()

	var unavailable []string
	if anyFailed {
		unavailable = append(unavailable, "tourism")
	}
	writeEnvelope(w, http.StatusOK, map[string]any{"items": items}, unavailable, false)
}

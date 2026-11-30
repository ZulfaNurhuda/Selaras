// Package tourism adalah lapisan anti-korupsi (ACL) ke konteks Tourism: model
// mentah destinasi mereka diterjemahkan menjadi "lokasi tujuan" milik konteks
// sendiri sebelum keluar dari layanan integrasi. Model asing Tourism tidak
// pernah sampai ke aplikasi.
package tourism

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"time"

	"github.com/sony/gobreaker/v2"

	"github.com/zulfanurhuda/selaras-il/internal/breaker"
)

// Destination adalah bentuk destinasi di konteks kita sendiri: hanya yang
// dibutuhkan untuk menampilkan kartu dan memanggil service Health, tidak
// menyalin seluruh model Tourism.
type Destination struct {
	Ref        string
	Name       string
	Lat        float64
	Lon        float64
	Category   string
	Region     string
	Summary    string
	ImageURL   string
	DistanceKm *float64
}

// Client adalah klien HTTP layanan upstream.
type Client struct {
	baseURL string
	apiKey  string
	http    *http.Client
	cb      *gobreaker.CircuitBreaker[any]
}

// NewClient membuat klien upstream.
func NewClient(baseURL, apiKey string, timeout time.Duration) *Client {
	return &Client{baseURL: baseURL, apiKey: apiKey, http: &http.Client{Timeout: timeout}, cb: breaker.New("tourism")}
}

type rawDestination struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Lat        float64  `json:"lat"`
	Lon        float64  `json:"lon"`
	Category   string   `json:"category"`
	Region     string   `json:"region"`
	Summary    string   `json:"summary"`
	ImageURL   string   `json:"image_url"`
	DistanceKm *float64 `json:"distance_km"`
}

type listResponse struct {
	Items []rawDestination `json:"items"`
}

func (c *Client) doGet(ctx context.Context, path string, q url.Values, out any) error {
	u := c.baseURL + path
	if len(q) > 0 {
		u += "?" + q.Encode()
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u, nil)
	if err != nil {
		return err
	}
	if c.apiKey != "" {
		req.Header.Set("X-API-Key", c.apiKey)
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode == http.StatusNotFound {
		return errNotFound
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("tourism status %d", resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

var errNotFound = fmt.Errorf("destinasi tidak ditemukan")

// IsNotFound melaporkan apakah galat berarti tidak ditemukan.
func IsNotFound(err error) bool { return errors.Is(err, errNotFound) }

// ListNearby mengambil destinasi di sekitar satu titik. radiusKm nil berarti
// memakai nilai default milik Tourism.
func (c *Client) ListNearby(ctx context.Context, lat, lon float64, radiusKm float64) ([]Destination, error) {
	return breaker.Do(c.cb, func() ([]Destination, error) {
		q := url.Values{
			"lat": {strconv.FormatFloat(lat, 'f', 6, 64)}, "lon": {strconv.FormatFloat(lon, 'f', 6, 64)},
			"radius_km": {strconv.FormatFloat(radiusKm, 'f', 1, 64)}, "sort": {"distance"}, "page_size": {"50"},
		}
		var resp listResponse
		if err := c.doGet(ctx, "/destinations", q, &resp); err != nil {
			return nil, err
		}
		out := make([]Destination, len(resp.Items))
		for i, d := range resp.Items {
			out[i] = translate(d)
		}
		return out, nil
	})
}

// Region adalah provinsi beserta jumlah destinasinya.
type Region struct {
	Name  string `json:"name"`
	Count int    `json:"count"`
}

// Regions mengambil provinsi yang punya destinasi.
func (c *Client) Regions(ctx context.Context) ([]Region, error) {
	return breaker.Do(c.cb, func() ([]Region, error) {
		var resp struct {
			Items []Region `json:"items"`
		}
		if err := c.doGet(ctx, "/regions", nil, &resp); err != nil {
			return nil, err
		}
		return resp.Items, nil
	})
}

// ListByRegion mengambil destinasi satu provinsi, urut nama.
func (c *Client) ListByRegion(ctx context.Context, region string) ([]Destination, error) {
	return breaker.Do(c.cb, func() ([]Destination, error) {
		q := url.Values{"region": {region}, "sort": {"name"}, "page_size": {"50"}}
		var resp listResponse
		if err := c.doGet(ctx, "/destinations", q, &resp); err != nil {
			return nil, err
		}
		out := make([]Destination, len(resp.Items))
		for i, d := range resp.Items {
			out[i] = translate(d)
		}
		return out, nil
	})
}

// Get mengambil detail satu destinasi lewat id (ref) milik Tourism.
func (c *Client) Get(ctx context.Context, ref string) (Destination, error) {
	return breaker.Do(c.cb, func() (Destination, error) {
		var raw rawDestination
		if err := c.doGet(ctx, "/destinations/"+url.PathEscape(ref), nil, &raw); err != nil {
			return Destination{}, err
		}
		return translate(raw), nil
	})
}

func translate(d rawDestination) Destination {
	return Destination{
		Ref: d.ID, Name: d.Name, Lat: d.Lat, Lon: d.Lon,
		Category: d.Category, Region: d.Region, Summary: d.Summary, ImageURL: d.ImageURL,
		DistanceKm: d.DistanceKm,
	}
}

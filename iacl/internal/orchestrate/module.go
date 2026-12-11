package orchestrate

import (
	"cmp"
	"time"

	"github.com/zulfanurhuda/selaras-il/internal/cache"
	"github.com/zulfanurhuda/selaras-il/internal/httpx"
	"github.com/zulfanurhuda/selaras-il/internal/token"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/education"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/home"
	"github.com/zulfanurhuda/selaras-il/internal/upstream/tourism"
)

// Module menampung handler orkestrasi.
type Module struct {
	tourism   *tourism.Client
	education *education.Client
	home      *home.Client
	exchanger *token.Exchanger

	educationAud string

	nearbyCache *cache.Cache[[]tourism.Destination]
	destCache   *cache.Cache[tourism.Destination]
	quizCache   *cache.Cache[education.QuizRef]
}

// Config menampung konfigurasi layanan.
type Config struct {
	CoreBaseURL      string
	CoreHMACKey      []byte // nil berarti kunci klien tidak ditandatangani
	TourismBaseURL   string
	TourismAPIKey    string
	EducationBaseURL string
	EducationAPIKey  string
	EducationAud     string

	// Nilai kosong memakai bawaan di NewModule.
	CoreTimeout      time.Duration
	TourismTimeout   time.Duration
	EducationTimeout time.Duration
	CacheFreshTTL    time.Duration
	CacheDetailTTL   time.Duration
	CacheStaleTTL    time.Duration
	QuizCount        int
	QuizDifficulty   string
}

// NewModule merakit modul beserta dependensinya.
func NewModule(cfg Config) *Module {
	coreTimeout := cmp.Or(cfg.CoreTimeout, 8*time.Second)
	fresh := cmp.Or(cfg.CacheFreshTTL, 10*time.Minute)
	detail := cmp.Or(cfg.CacheDetailTTL, time.Hour)
	stale := cmp.Or(cfg.CacheStaleTTL, 24*time.Hour)
	eduClient := education.NewClient(cfg.EducationBaseURL, cfg.EducationAPIKey)
	eduClient.Configure(cmp.Or(cfg.EducationTimeout, 8*time.Second), cmp.Or(cfg.QuizCount, 5), cmp.Or(cfg.QuizDifficulty, "easy"))
	return &Module{
		tourism:      tourism.NewClient(cfg.TourismBaseURL, cfg.TourismAPIKey, cmp.Or(cfg.TourismTimeout, 5*time.Second)),
		education:    eduClient,
		home:         home.NewClient(cfg.CoreBaseURL, coreTimeout, httpx.SigningTransport(nil, cfg.CoreHMACKey)),
		exchanger:    token.NewExchanger(cfg.CoreBaseURL, coreTimeout, httpx.SigningTransport(nil, cfg.CoreHMACKey)),
		educationAud: cfg.EducationAud,
		nearbyCache:  cache.New[[]tourism.Destination](256, fresh, stale),
		destCache:    cache.New[tourism.Destination](512, detail, stale),
		quizCache:    cache.New[education.QuizRef](128, fresh, stale),
	}
}

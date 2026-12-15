// Program il adalah layanan integrasi selaREST: satu-satunya alamat yang dipanggil
// aplikasi mobile. Pada tahap ini hanya operasi passthrough ke service inti sendiri
// yang tersedia; adapter ke konteks lain (Tourism, Education) menyusul setelah
// kontraknya disepakati tertulis.
package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/ProSiton/selaras-il/api/openapi"
	"github.com/ProSiton/selaras-il/internal/config"
	"github.com/ProSiton/selaras-il/internal/httpx"
	"github.com/ProSiton/selaras-il/internal/orchestrate"
	"github.com/ProSiton/selaras-il/internal/proxy"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "pakai: il <serve|healthcheck>")
		os.Exit(1)
	}
	switch os.Args[1] {
	case "serve":
		runServe()
	case "healthcheck":
		runHealthcheck()
	default:
		fmt.Fprintf(os.Stderr, "subperintah tidak dikenal: %s\n", os.Args[1])
		os.Exit(1)
	}
}

func setupLogger(cfg config.Config) {
	level := slog.LevelInfo
	switch cfg.LogLevel {
	case "debug":
		level = slog.LevelDebug
	case "warn":
		level = slog.LevelWarn
	case "error":
		level = slog.LevelError
	}
	var h slog.Handler
	if cfg.AppEnv == "production" {
		h = slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: level})
	} else {
		h = slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: level})
	}
	slog.SetDefault(slog.New(h).With("service", "selaras-il"))
}

func runHealthcheck() {
	cfg := config.Load()
	req, err := http.NewRequestWithContext(context.Background(), http.MethodGet, "http://localhost"+cfg.HTTPAddr+"/api/v1/health", nil)
	if err != nil {
		os.Exit(1)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		os.Exit(1)
	}
	_ = resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		os.Exit(1)
	}
	os.Exit(0)
}

func runServe() {
	cfg := config.Load()
	setupLogger(cfg)

	homeProxy, err := proxy.NewHomeProxy(cfg.CoreBaseURL)
	if err != nil {
		slog.Error("membuat proxy ke core", "err", err)
		os.Exit(1)
	}
	homeProxy.Transport = httpx.SigningTransport(nil, cfg.CoreHMACKey)
	allowlist := proxy.HomeAllowlist()

	orch := orchestrate.NewModule(orchestrate.Config{
		CoreBaseURL:      cfg.CoreBaseURL,
		CoreHMACKey:      cfg.CoreHMACKey,
		TourismBaseURL:   cfg.TourismBaseURL,
		TourismAPIKey:    cfg.TourismAPIKey,
		EducationBaseURL: cfg.EducationBaseURL,
		EducationAPIKey:  cfg.EducationAPIKey,
		EducationAud:     cfg.EducationAud,
		CoreTimeout:      cfg.CoreTimeout,
		TourismTimeout:   cfg.TourismTimeout,
		EducationTimeout: cfg.EducationTimeout,
		CacheFreshTTL:    cfg.CacheFreshTTL,
		CacheDetailTTL:   cfg.CacheDetailTTL,
		CacheStaleTTL:    cfg.CacheStaleTTL,
		QuizCount:        cfg.QuizCount,
		QuizDifficulty:   cfg.QuizDifficulty,
	})

	mux := http.NewServeMux()
	openapi.Mount(mux)
	mux.HandleFunc("GET /api/v1/nearby-destinations", orch.HandleNearbyDestinations)
	mux.HandleFunc("GET /api/v1/regions", orch.HandleRegions)
	mux.HandleFunc("GET /api/v1/bookmarks", orch.HandleBookmarks)
	mux.HandleFunc("GET /api/v1/destinations/{ref}/visit-guide", orch.HandleVisitGuide)
	mux.HandleFunc("GET /api/v1/topics/{slug}/quiz", orch.HandleTopicQuiz)
	mux.HandleFunc("POST /api/v1/quiz-attempts", orch.HandleStartQuizAttempt)
	mux.HandleFunc("POST /api/v1/quiz-attempts/{id}/submit", orch.HandleSubmitQuizAttempt)
	mux.HandleFunc("DELETE /api/v1/account", orch.HandleDeleteAccount)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if !proxy.Allowed(allowlist, r.Method, r.URL.Path) {
			httpx.WriteError(w, http.StatusNotFound, "not_found", "Operasi tidak dikenal")
			return
		}
		homeProxy.ServeHTTP(w, r)
	})

	trustedCIDRs := httpx.ParseCIDRs(cfg.TrustedProxyCIDRs)
	limiterIP := httpx.NewLimiter(cfg.RatePublicPerMin)
	limiterUser := httpx.NewLimiter(cfg.RateUserPerMin)
	limiterIPCeiling := httpx.NewLimiter(cfg.RateIPCeilingPerMin)
	defer limiterIP.Close()
	defer limiterUser.Close()
	defer limiterIPCeiling.Close()

	handler := httpx.Recover(
		httpx.CORS(
			httpx.RequestID(
				httpx.WithClientKey(trustedCIDRs)(
					httpx.AccessLog(
						httpx.LimitInFlight(cfg.MaxInFlight, "/api/v1/health")(
							httpx.Compress(
								httpx.RateLimit(limiterUser, limiterIP, limiterIPCeiling, trustedCIDRs)(httpx.CaptureRoute(mux)),
							),
						),
					),
				),
			),
		),
	)

	srv := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}

	go func() {
		slog.Info("mendengarkan", "addr", cfg.HTTPAddr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			slog.Error("server berhenti", "err", err)
			os.Exit(1)
		}
	}()

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()
	<-ctx.Done()

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}

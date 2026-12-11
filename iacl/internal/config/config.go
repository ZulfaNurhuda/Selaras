// Package config memuat konfigurasi layanan integrasi dari environment variable.
package config

import (
	"encoding/base64"
	"fmt"
	"os"
	"strconv"
	"time"
)

// Config menampung konfigurasi layanan.
type Config struct {
	AppEnv              string
	HTTPAddr            string
	LogLevel            string
	CoreBaseURL         string
	CoreServiceID       string
	CoreHMACKey         []byte // nil berarti kunci klien tidak ditandatangani
	TrustedProxyCIDRs   string
	RatePublicPerMin    int
	MaxInFlight         int // permintaan bersamaan sebelum 503
	RateUserPerMin      int
	RateIPCeilingPerMin int

	TourismBaseURL   string
	TourismAPIKey    string
	EducationBaseURL string
	EducationAPIKey  string
	EducationAud     string

	CoreTimeout      time.Duration
	TourismTimeout   time.Duration
	EducationTimeout time.Duration
	CacheFreshTTL    time.Duration
	CacheDetailTTL   time.Duration
	CacheStaleTTL    time.Duration
	QuizCount        int
	QuizDifficulty   string
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		fmt.Fprintf(os.Stderr, "config: environment variable wajib %s tidak diisi\n", key)
		os.Exit(1)
	}
	return v
}

func envDefault(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func envIntDefault(key string, def int) int {
	v := os.Getenv(key)
	if v == "" {
		return def
	}
	n, err := strconv.Atoi(v)
	if err != nil {
		fmt.Fprintf(os.Stderr, "config: %s bukan angka: %v\n", key, err)
		os.Exit(1)
	}
	return n
}

// Load membaca konfigurasi. Alamat core sendiri dan layanan tetangga wajib
// diisi, tidak ada bawaan dan tidak ada data tiruan.
func Load() Config {
	return Config{
		AppEnv:              envDefault("APP_ENV", "development"),
		HTTPAddr:            envDefault("HTTP_ADDR", ":8080"),
		LogLevel:            envDefault("LOG_LEVEL", "info"),
		CoreBaseURL:         mustEnv("CORE_BASE_URL"),
		CoreServiceID:       envDefault("CORE_SERVICE_ID", "health-core"),
		CoreHMACKey:         optBase64Key("IL_CORE_HMAC_KEY"),
		TrustedProxyCIDRs:   envDefault("TRUSTED_PROXY_CIDRS", "127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"),
		RatePublicPerMin:    envIntDefault("RATE_PUBLIC_PER_MIN", 240),
		RateUserPerMin:      envIntDefault("RATE_USER_PER_MIN", 240),
		RateIPCeilingPerMin: envPositiveIntDefault("RATE_IP_CEILING_PER_MIN", 1200),
		MaxInFlight:         envIntDefault("MAX_IN_FLIGHT", 64),

		TourismBaseURL:   mustEnv("UPSTREAM_TOURISM_BASE_URL"),
		TourismAPIKey:    os.Getenv("UPSTREAM_TOURISM_API_KEY"),
		EducationBaseURL: mustEnv("UPSTREAM_EDUCATION_BASE_URL"),
		EducationAPIKey:  os.Getenv("UPSTREAM_EDUCATION_API_KEY"),
		EducationAud:     envDefault("UPSTREAM_EDUCATION_AUD", "education-core"),

		CoreTimeout:      optDuration("CORE_TIMEOUT"),
		TourismTimeout:   optDuration("UPSTREAM_TOURISM_TIMEOUT"),
		EducationTimeout: optDuration("UPSTREAM_EDUCATION_TIMEOUT"),
		CacheFreshTTL:    optDuration("CACHE_FRESH_TTL"),
		CacheDetailTTL:   optDuration("CACHE_DETAIL_TTL"),
		CacheStaleTTL:    optDuration("CACHE_STALE_TTL"),
		QuizCount:        optInt("QUIZ_QUESTION_COUNT"),
		QuizDifficulty:   os.Getenv("QUIZ_DIFFICULTY"),
	}
}

// envPositiveIntDefault seperti envIntDefault, tetapi nilai harus bilangan bulat
// positif. Isian lain menghentikan proses.
func envPositiveIntDefault(key string, def int) int {
	n := envIntDefault(key, def)
	if n <= 0 {
		fmt.Fprintf(os.Stderr, "config: %s harus bilangan bulat positif\n", key)
		os.Exit(1)
	}
	return n
}

// optBase64Key mengembalikan nil bila kosong (fitur mati). Isian harus base64 standar
// 32 byte, dan isian yang tidak valid menghentikan proses tanpa mencetak nilainya.
func optBase64Key(key string) []byte {
	v := os.Getenv(key)
	if v == "" {
		return nil
	}
	b, err := base64.StdEncoding.DecodeString(v)
	if err != nil || len(b) != 32 {
		fmt.Fprintf(os.Stderr, "config: %s harus base64 standar 32 byte\n", key)
		os.Exit(1)
	}
	return b
}

// optDuration dan optInt mengembalikan 0 bila environment variable kosong. Nilai bawaan
// ditentukan di tempat pemakaiannya. Isian yang tidak valid menghentikan proses.
func optDuration(key string) time.Duration {
	v := os.Getenv(key)
	if v == "" {
		return 0
	}
	d, err := time.ParseDuration(v)
	if err != nil || d <= 0 {
		fmt.Fprintf(os.Stderr, "config: %s bukan durasi positif\n", key)
		os.Exit(1)
	}
	return d
}

func optInt(key string) int {
	v := os.Getenv(key)
	if v == "" {
		return 0
	}
	n, err := strconv.Atoi(v)
	if err != nil || n <= 0 {
		fmt.Fprintf(os.Stderr, "config: %s bukan bilangan bulat positif\n", key)
		os.Exit(1)
	}
	return n
}

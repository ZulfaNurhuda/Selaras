// Package breaker membungkus pengaturan pemutus sirkuit yang seragam untuk
// semua klien upstream: terbuka setelah kegagalan berturut-turut atau rasio
// gagal tinggi, supaya panggilan ke upstream yang sedang bermasalah gagal
// seketika (tanpa menunggu timeout) selama jendela pendinginan.
package breaker

import (
	"time"

	"github.com/sony/gobreaker/v2"
)

// New membuat circuit breaker bernama.
func New(name string) *gobreaker.CircuitBreaker[any] {
	return gobreaker.NewCircuitBreaker[any](gobreaker.Settings{
		Name:        name,
		MaxRequests: 1,
		Interval:    30 * time.Second,
		Timeout:     20 * time.Second,
		ReadyToTrip: func(c gobreaker.Counts) bool {
			return c.ConsecutiveFailures >= 5 ||
				(c.Requests >= 10 && float64(c.TotalFailures)/float64(c.Requests) >= 0.6)
		},
	})
}

// Do menjalankan fn lewat breaker dan melakukan type assertion ke T, supaya
// pemanggil tetap mendapat nilai bertipe tanpa harus menulis assertion
// berulang di setiap klien upstream.
func Do[T any](b *gobreaker.CircuitBreaker[any], fn func() (T, error)) (T, error) {
	v, err := b.Execute(func() (any, error) { return fn() })
	if err != nil {
		var zero T
		return zero, err
	}
	return v.(T), nil
}

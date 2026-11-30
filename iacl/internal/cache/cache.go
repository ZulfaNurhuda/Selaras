// Package cache menyediakan cache TTL generik dengan dua jenjang: segar
// (dipakai langsung) dan basi (dipakai hanya bila pengambilan ulang gagal).
// Permintaan serentak untuk kunci yang sama digabung lewat singleflight supaya
// upstream yang lambat tidak dibombardir panggilan bersamaan untuk data yang sama.
package cache

import (
	"sync"
	"time"

	lru "github.com/hashicorp/golang-lru/v2/expirable"
	"golang.org/x/sync/singleflight"
)

type entry[T any] struct {
	value      T
	freshUntil time.Time
}

// Cache adalah cache di memori.
type Cache[T any] struct {
	mu       sync.Mutex
	lru      *lru.LRU[string, entry[T]]
	sf       singleflight.Group
	freshTTL time.Duration
}

// New membuat cache dengan ukuran maksimal `size` entri. `staleTTL` adalah masa
// hidup maksimum di LRU (entri dibuang total setelah ini, bahkan untuk dipakai
// sebagai data basi). `freshTTL` harus lebih kecil dari `staleTTL`.
func New[T any](size int, freshTTL, staleTTL time.Duration) *Cache[T] {
	return &Cache[T]{
		lru:      lru.NewLRU[string, entry[T]](size, nil, staleTTL),
		freshTTL: freshTTL,
	}
}

// Get mengembalikan nilai segar bila ada, atau memanggil fetch dan menyimpan
// hasilnya. Bila fetch gagal dan ada nilai lama (meski sudah basi), nilai lama
// itu dikembalikan dengan stale=true dan error=nil, supaya pemanggil tidak perlu
// membedakan "belum pernah ada data" dari "upstream sedang bermasalah" secara
// manual di setiap tempat pemakaian.
func (c *Cache[T]) Get(key string, fetch func() (T, error)) (value T, stale bool, err error) {
	c.mu.Lock()
	if e, ok := c.lru.Get(key); ok && time.Now().Before(e.freshUntil) {
		c.mu.Unlock()
		return e.value, false, nil
	}
	c.mu.Unlock()

	v, sfErr, _ := c.sf.Do(key, func() (any, error) {
		val, err := fetch()
		if err != nil {
			return nil, err
		}
		c.mu.Lock()
		c.lru.Add(key, entry[T]{value: val, freshUntil: time.Now().Add(c.freshTTL)})
		c.mu.Unlock()
		return val, nil
	})
	if sfErr == nil {
		return v.(T), false, nil
	}

	c.mu.Lock()
	e, ok := c.lru.Get(key)
	c.mu.Unlock()
	if ok {
		return e.value, true, nil
	}
	var zero T
	return zero, false, sfErr
}

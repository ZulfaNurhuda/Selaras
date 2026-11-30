// Package orchestrate menggabungkan panggilan ke service inti sendiri dan ke
// konteks lain (Tourism, Education) menjadi satu operasi untuk aplikasi. Setiap
// operasi di sini mengembalikan envelope seragam sehingga aplikasi tahu bagian
// mana yang berhasil dihitung dan mana yang tidak, tanpa perlu menduga dari
// kode status HTTP saja.
package orchestrate

import (
	"net/http"

	"github.com/zulfanurhuda/selaras-il/internal/httpx"
)

// Meta adalah metadata respons gabungan.
type Meta struct {
	Partial     bool     `json:"partial"`
	Unavailable []string `json:"unavailable"`
	Stale       bool     `json:"stale"`
}

// Envelope membungkus data dan metadata respons.
type Envelope struct {
	Data any  `json:"data"`
	Meta Meta `json:"meta"`
}

func writeEnvelope(w http.ResponseWriter, status int, data any, unavailable []string, stale bool) {
	if unavailable == nil {
		unavailable = []string{}
	}
	httpx.WriteJSON(w, status, Envelope{
		Data: data,
		Meta: Meta{Partial: len(unavailable) > 0, Unavailable: unavailable, Stale: stale},
	})
}

// bearerFrom membaca token aplikasi dari header Authorization. IL tidak
// memverifikasi tanda tangannya (bukan pihak yang berwenang); ini hanya
// meneruskan nilai mentah untuk ditukar atau diteruskan ke upstream yang
// berwenang memverifikasi.
func bearerFrom(r *http.Request) string {
	const prefix = "Bearer "
	h := r.Header.Get("Authorization")
	if len(h) > len(prefix) && h[:len(prefix)] == prefix {
		return h[len(prefix):]
	}
	return ""
}

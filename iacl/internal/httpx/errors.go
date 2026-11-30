// Package httpx memuat middleware dan utilitas HTTP bersama layanan integrasi.
package httpx

import (
	"encoding/json"
	"net/http"
)

// Detail menjelaskan satu galat pada field.
type Detail struct {
	Field string `json:"field,omitempty"`
	Issue string `json:"issue"`
}

// ErrBody adalah badan respons galat.
type ErrBody struct {
	Error struct {
		Code    string   `json:"code"`
		Message string   `json:"message"`
		Details []Detail `json:"details,omitempty"`
	} `json:"error"`
}

// WriteError menulis respons galat JSON.
func WriteError(w http.ResponseWriter, status int, code, msg string, d ...Detail) {
	var b ErrBody
	b.Error.Code, b.Error.Message, b.Error.Details = code, msg, d
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(b)
}

// WriteJSON menulis respons JSON.
func WriteJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

package main

import (
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"mangahub/internal/handler"
	"mangahub/internal/mangadex"
)

func main() {
	addr := getenv("BACKEND_ADDR", ":8080")
	allowedOrigins := getenv("ALLOWED_ORIGINS", "*")
	userAgent := getenv("USER_AGENT", "manga-hub-backend/0.1")

	client := mangadex.NewClient(userAgent, 30*time.Second)

	mangaHandler := handler.NewMangaHandler(client)
	chapterHandler := handler.NewChapterHandler(client)

	mux := http.NewServeMux()
	mux.Handle("/api/manga/", mangaHandler)
	mux.Handle("/api/chapter/", chapterHandler)
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	rateLimiter := handler.NewRateLimiter(5, 10)
	wrapped := handler.WithCORS(allowedOrigins, handler.WithRateLimit(rateLimiter, mux))

	log.Printf("backend listening on %s", addr)
	if err := http.ListenAndServe(addr, wrapped); err != nil {
		log.Fatalf("server error: %v", err)
	}
}

func getenv(key, fallback string) string {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	return value
}

package handler

import (
	"io"
	"net/http"
	"strconv"
	"strings"

	"mangahub/internal/mangadex"
)

type ChapterHandler struct {
	client *mangadex.Client
}

func NewChapterHandler(client *mangadex.Client) *ChapterHandler {
	return &ChapterHandler{client: client}
}

func (h *ChapterHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}

	if r.Method != http.MethodGet {
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	if strings.HasPrefix(r.URL.Path, "/api/chapter/") && strings.HasSuffix(r.URL.Path, "/pages") {
		h.handlePages(w, r)
		return
	}

	if strings.HasPrefix(r.URL.Path, "/api/chapter/") && strings.HasSuffix(r.URL.Path, "/proxy") {
		h.handleProxy(w, r)
		return
	}

	writeJSONError(w, http.StatusNotFound, "not found")
}

func (h *ChapterHandler) handlePages(w http.ResponseWriter, r *http.Request) {
	chapterID := strings.TrimPrefix(r.URL.Path, "/api/chapter/")
	chapterID = strings.TrimSuffix(chapterID, "/pages")
	chapterID = strings.Trim(chapterID, "/")
	if chapterID == "" || strings.Contains(chapterID, "/") {
		writeJSONError(w, http.StatusBadRequest, "invalid chapter id")
		return
	}

	quality := strings.TrimSpace(r.URL.Query().Get("quality"))
	if quality == "" {
		quality = "data-saver"
	}

	pages, err := h.client.GetChapterImages(r.Context(), chapterID, quality)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}

	writeJSON(w, http.StatusOK, map[string][]string{"pages": pages})
}

func (h *ChapterHandler) handleProxy(w http.ResponseWriter, r *http.Request) {
	chapterID := strings.TrimPrefix(r.URL.Path, "/api/chapter/")
	chapterID = strings.TrimSuffix(chapterID, "/proxy")
	chapterID = strings.Trim(chapterID, "/")
	if chapterID == "" || strings.Contains(chapterID, "/") {
		writeJSONError(w, http.StatusBadRequest, "invalid chapter id")
		return
	}

	quality := strings.TrimSpace(r.URL.Query().Get("quality"))
	if quality == "" {
		quality = "data-saver"
	}

	pageIndex, err := strconv.Atoi(r.URL.Query().Get("page"))
	if err != nil || pageIndex < 0 {
		writeJSONError(w, http.StatusBadRequest, "invalid page index")
		return
	}

	atHome, err := h.client.GetAtHome(r.Context(), chapterID)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}

	files, err := selectQualityFiles(atHome, quality)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, err.Error())
		return
	}

	if pageIndex >= len(files) {
		writeJSONError(w, http.StatusBadRequest, "page out of range")
		return
	}

	imageURL := atHome.BaseURL + "/" + quality + "/" + atHome.Chapter.Hash + "/" + files[pageIndex]
	resp, err := h.client.GetImage(r.Context(), imageURL)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(resp.Body)
		writeJSONError(w, http.StatusBadGateway, string(body))
		return
	}

	if contentType := resp.Header.Get("Content-Type"); contentType != "" {
		w.Header().Set("Content-Type", contentType)
	}
	w.WriteHeader(http.StatusOK)
	_, _ = io.Copy(w, resp.Body)
}

func selectQualityFiles(result mangadex.AtHomeResponse, quality string) ([]string, error) {
	switch quality {
	case "data":
		return result.Chapter.Data, nil
	case "data-saver":
		return result.Chapter.DataSaver, nil
	default:
		return nil, errInvalidQuality
	}
}

var errInvalidQuality = &httpError{status: http.StatusBadRequest, message: "quality must be data or data-saver"}

type httpError struct {
	status  int
	message string
}

func (e *httpError) Error() string {
	return e.message
}

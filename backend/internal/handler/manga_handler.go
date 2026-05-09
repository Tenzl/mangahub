package handler

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"mangahub/internal/mangadex"
)

type MangaHandler struct {
	client *mangadex.Client
}

func NewMangaHandler(client *mangadex.Client) *MangaHandler {
	return &MangaHandler{client: client}
}

func (h *MangaHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}

	if r.Method != http.MethodGet {
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	if r.URL.Path == "/api/manga/search" {
		h.handleSearch(w, r)
		return
	}

	if r.URL.Path == "/api/manga/cover" {
		h.handleCover(w, r)
		return
	}

	if r.URL.Path == "/api/manga/by-tag" {
		h.handleByTag(w, r)
		return
	}

	if strings.HasPrefix(r.URL.Path, "/api/manga/") && strings.HasSuffix(r.URL.Path, "/chapters") {
		h.handleChapters(w, r)
		return
	}

	if strings.HasPrefix(r.URL.Path, "/api/manga/") {
		h.handleDetail(w, r)
		return
	}

	writeJSONError(w, http.StatusNotFound, "not found")
}

func (h *MangaHandler) handleDetail(w http.ResponseWriter, r *http.Request) {
	mangaID := strings.TrimPrefix(r.URL.Path, "/api/manga/")
	mangaID = strings.Trim(mangaID, "/")
	if mangaID == "" || strings.Contains(mangaID, "/") {
		writeJSONError(w, http.StatusBadRequest, "invalid manga id")
		return
	}

	mdQuery := url.Values{}
	mdQuery.Add("includes[]", "cover_art")
	mdQuery.Add("includes[]", "author")
	mdQuery.Add("includes[]", "artist")

	status, body, err := h.client.GetRaw(r.Context(), "/manga/"+mangaID, mdQuery, 30*time.Second)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}

	writeRaw(w, status, body)
}

func (h *MangaHandler) handleSearch(w http.ResponseWriter, r *http.Request) {
	query := strings.TrimSpace(r.URL.Query().Get("q"))
	if query == "" {
		writeJSONError(w, http.StatusBadRequest, "missing q parameter")
		return
	}

	limit := parseInt(r.URL.Query().Get("limit"), 10)

	mdQuery := url.Values{}
	mdQuery.Set("title", query)
	mdQuery.Set("limit", strconv.Itoa(limit))
	mdQuery.Add("includes[]", "cover_art")
	mdQuery.Add("includes[]", "author")
	mdQuery.Add("contentRating[]", "safe")
	mdQuery.Add("contentRating[]", "suggestive")

	status, body, err := h.client.GetRaw(r.Context(), "/manga", mdQuery, 30*time.Second)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}

	writeRaw(w, status, body)
}

func (h *MangaHandler) handleChapters(w http.ResponseWriter, r *http.Request) {
	mangaID := strings.TrimPrefix(r.URL.Path, "/api/manga/")
	mangaID = strings.TrimSuffix(mangaID, "/chapters")
	mangaID = strings.Trim(mangaID, "/")
	if mangaID == "" || strings.Contains(mangaID, "/") {
		writeJSONError(w, http.StatusBadRequest, "invalid manga id")
		return
	}

	lang := strings.TrimSpace(r.URL.Query().Get("lang"))
	order := strings.TrimSpace(r.URL.Query().Get("order"))
	limit := parseInt(r.URL.Query().Get("limit"), 100)
	offset := parseInt(r.URL.Query().Get("offset"), 0)

	mdQuery := url.Values{}
	mdQuery.Set("limit", strconv.Itoa(limit))
	if offset > 0 {
		mdQuery.Set("offset", strconv.Itoa(offset))
	}
	if lang != "" {
		mdQuery.Add("translatedLanguage[]", lang)
	}
	if order == "" {
		order = "asc"
	}
	mdQuery.Set("order[volume]", "asc")
	mdQuery.Set("order[chapter]", order)
	mdQuery.Add("includes[]", "scanlation_group")
	mdQuery.Add("contentRating[]", "safe")
	mdQuery.Add("contentRating[]", "suggestive")
	mdQuery.Add("contentRating[]", "erotica")

	status, body, err := h.client.GetRaw(r.Context(), "/manga/"+mangaID+"/feed", mdQuery, 30*time.Second)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}

	writeRaw(w, status, body)
}

func (h *MangaHandler) handleByTag(w http.ResponseWriter, r *http.Request) {
	tagID := strings.TrimSpace(r.URL.Query().Get("tagId"))
	if tagID == "" {
		writeJSONError(w, http.StatusBadRequest, "missing tagId parameter")
		return
	}

	limit := parseInt(r.URL.Query().Get("limit"), 8)

	mdQuery := url.Values{}
	mdQuery.Set("limit", strconv.Itoa(limit))
	mdQuery.Add("includes[]", "cover_art")
	mdQuery.Add("contentRating[]", "safe")
	mdQuery.Add("contentRating[]", "suggestive")
	mdQuery.Add("includedTags[]", tagID)
	mdQuery.Set("order[followedCount]", "desc")

	status, body, err := h.client.GetRaw(r.Context(), "/manga", mdQuery, 30*time.Second)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}

	writeRaw(w, status, body)
}

func (h *MangaHandler) handleCover(w http.ResponseWriter, r *http.Request) {
	mangaID := strings.TrimSpace(r.URL.Query().Get("mangaId"))
	fileName := strings.TrimSpace(r.URL.Query().Get("fileName"))
	if mangaID == "" || fileName == "" {
		writeJSONError(w, http.StatusBadRequest, "missing mangaId or fileName")
		return
	}

	size := strings.TrimSpace(r.URL.Query().Get("size"))
	if size == "" {
		size = "512"
	}
	if size != "256" && size != "512" {
		writeJSONError(w, http.StatusBadRequest, "invalid size")
		return
	}

	imageURL := fmt.Sprintf("https://uploads.mangadex.org/covers/%s/%s.%s.jpg", mangaID, fileName, size)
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

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func writeRaw(w http.ResponseWriter, status int, body []byte) {
	w.Header().Set("Content-Type", "application/json")
	if status == 0 {
		status = http.StatusBadGateway
	}
	w.WriteHeader(status)
	_, _ = w.Write(body)
}

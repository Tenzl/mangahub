Dưới đây là cách lấy manga từ MangaDex bằng Go theo flow chuẩn:

Search manga → lấy manga ID → lấy chapter feed → lấy page image URL → download ảnh.
MangaDex API hiện tại dùng base API https://api.mangadex.org, bản docs API ghi là v5.13.1 và có chính sách sử dụng: phải credit MangaDex, credit nhóm dịch nếu cho đọc chapter, và không chạy ads/paid service trên app dùng API của họ.

1. Flow API cần hiểu
Bước 1: Tìm manga

Endpoint:

GET /manga?title=one piece

Docs MangaDex nói endpoint /manga dùng để search manga, thường truyền query title.

Bước 2: Lấy chapter của manga

Endpoint:

GET /manga/{mangaId}/feed

MangaDex gọi đây là “Manga Feed”, chứa danh sách chapter, language, volume, chapter number…

Ví dụ lọc chapter tiếng Anh:

GET /manga/{mangaId}/feed?translatedLanguage[]=en

Docs cũng dùng ISO language code như en cho English.

Bước 3: Lấy link ảnh từng trang

Endpoint:

GET /at-home/server/{chapterId}

Endpoint này trả về:

{
  "baseUrl": "...",
  "chapter": {
    "hash": "...",
    "data": ["page1.png", "page2.png"],
    "dataSaver": ["page1.jpg", "page2.jpg"]
  }
}

MangaDex có 2 quality: data là ảnh gốc, data-saver là ảnh nén nhẹ hơn. URL ảnh được ghép theo format:

baseUrl / quality / chapterHash / filename

Ví dụ:

https://.../data-saver/{hash}/{filename}

2. Code Go hoàn chỉnh: search manga và tải chapter đầu tiên

Tạo project:

mkdir mangadex-go-demo
cd mangadex-go-demo
go mod init mangadex-go-demo

Tạo file main.go:

package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const apiBase = "https://api.mangadex.org"

var client = &http.Client{
	Timeout: 30 * time.Second,
}

type MangaSearchResponse struct {
	Result string `json:"result"`
	Data   []struct {
		ID         string `json:"id"`
		Attributes struct {
			Title map[string]string `json:"title"`
		} `json:"attributes"`
	} `json:"data"`
}

type ChapterFeedResponse struct {
	Result string `json:"result"`
	Data   []struct {
		ID         string `json:"id"`
		Attributes struct {
			Title              string `json:"title"`
			Chapter            string `json:"chapter"`
			Volume             string `json:"volume"`
			TranslatedLanguage string `json:"translatedLanguage"`
		} `json:"attributes"`
	} `json:"data"`
}

type AtHomeResponse struct {
	Result  string `json:"result"`
	BaseURL string `json:"baseUrl"`
	Chapter struct {
		Hash      string   `json:"hash"`
		Data      []string `json:"data"`
		DataSaver []string `json:"dataSaver"`
	} `json:"chapter"`
}

func getJSON(path string, query url.Values, out any) error {
	u, err := url.Parse(apiBase + path)
	if err != nil {
		return err
	}
	u.RawQuery = query.Encode()

	req, err := http.NewRequest("GET", u.String(), nil)
	if err != nil {
		return err
	}

	// MangaDex yêu cầu User-Agent rõ ràng, không spoof.
	req.Header.Set("User-Agent", "mangadex-go-demo/0.1")

	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("request failed: %s\n%s", resp.Status, string(body))
	}

	return json.NewDecoder(resp.Body).Decode(out)
}

func searchManga(title string) (string, string, error) {
	query := url.Values{}
	query.Set("title", title)
	query.Set("limit", "1")

	var result MangaSearchResponse
	if err := getJSON("/manga", query, &result); err != nil {
		return "", "", err
	}

	if len(result.Data) == 0 {
		return "", "", fmt.Errorf("không tìm thấy manga: %s", title)
	}

	manga := result.Data[0]
	displayTitle := manga.Attributes.Title["en"]
	if displayTitle == "" {
		for _, v := range manga.Attributes.Title {
			displayTitle = v
			break
		}
	}

	return manga.ID, displayTitle, nil
}

func getFirstChapter(mangaID string, lang string) (string, string, error) {
	query := url.Values{}
	query.Set("limit", "1")
	query.Add("translatedLanguage[]", lang)

	// asc = chapter đầu tiên, desc = chapter mới nhất
	query.Set("order[chapter]", "asc")

	var result ChapterFeedResponse
	if err := getJSON("/manga/"+mangaID+"/feed", query, &result); err != nil {
		return "", "", err
	}

	if len(result.Data) == 0 {
		return "", "", fmt.Errorf("không tìm thấy chapter ngôn ngữ: %s", lang)
	}

	chapter := result.Data[0]
	chapterLabel := chapter.Attributes.Chapter
	if chapterLabel == "" {
		chapterLabel = "unknown"
	}

	return chapter.ID, chapterLabel, nil
}

func getChapterImages(chapterID string, quality string) ([]string, error) {
	var result AtHomeResponse
	if err := getJSON("/at-home/server/"+chapterID, url.Values{}, &result); err != nil {
		return nil, err
	}

	var files []string
	switch quality {
	case "data":
		files = result.Chapter.Data
	case "data-saver":
		files = result.Chapter.DataSaver
	default:
		return nil, fmt.Errorf("quality chỉ được là data hoặc data-saver")
	}

	imageURLs := make([]string, 0, len(files))
	for _, file := range files {
		imageURL := fmt.Sprintf("%s/%s/%s/%s", result.BaseURL, quality, result.Chapter.Hash, file)
		imageURLs = append(imageURLs, imageURL)
	}

	return imageURLs, nil
}

func downloadFile(fileURL string, outputPath string) error {
	req, err := http.NewRequest("GET", fileURL, nil)
	if err != nil {
		return err
	}

	// Không gửi Authorization header khi tải ảnh.
	req.Header.Set("User-Agent", "mangadex-go-demo/0.1")

	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("download failed: %s\n%s", resp.Status, string(body))
	}

	out, err := os.Create(outputPath)
	if err != nil {
		return err
	}
	defer out.Close()

	_, err = io.Copy(out, resp.Body)
	return err
}

func safeName(s string) string {
	s = strings.TrimSpace(s)
	s = strings.ReplaceAll(s, "/", "-")
	s = strings.ReplaceAll(s, "\\", "-")
	s = strings.ReplaceAll(s, ":", "-")
	return s
}

func main() {
	if len(os.Args) < 2 {
		fmt.Println(`Usage: go run . "one piece"`)
		return
	}

	title := os.Args[1]
	lang := "en"
	quality := "data-saver" // đổi thành "data" nếu muốn ảnh gốc

	mangaID, mangaTitle, err := searchManga(title)
	if err != nil {
		panic(err)
	}

	fmt.Println("Manga:", mangaTitle)
	fmt.Println("Manga ID:", mangaID)

	chapterID, chapterNumber, err := getFirstChapter(mangaID, lang)
	if err != nil {
		panic(err)
	}

	fmt.Println("Chapter:", chapterNumber)
	fmt.Println("Chapter ID:", chapterID)

	imageURLs, err := getChapterImages(chapterID, quality)
	if err != nil {
		panic(err)
	}

	folder := filepath.Join("downloads", safeName(mangaTitle), "chapter-"+safeName(chapterNumber))
	if err := os.MkdirAll(folder, 0755); err != nil {
		panic(err)
	}

	for i, imageURL := range imageURLs {
		ext := filepath.Ext(imageURL)
		if ext == "" {
			ext = ".jpg"
		}

		outputPath := filepath.Join(folder, fmt.Sprintf("%03d%s", i+1, ext))

		fmt.Printf("Downloading page %d/%d...\n", i+1, len(imageURLs))

		if err := downloadFile(imageURL, outputPath); err != nil {
			fmt.Println("Error:", err)
			continue
		}
	}

	fmt.Println("Done. Saved to:", folder)
}

Chạy:

go run . "one piece"

Muốn lấy chapter mới nhất thì sửa dòng này:

query.Set("order[chapter]", "asc")

thành:

query.Set("order[chapter]", "desc")
3. Các điểm rất dễ sai

Không hardcode baseUrl. MangaDex nói baseUrl từ /at-home/server/{chapterId} có thời hạn, họ đảm bảo khoảng 15 phút; hết hạn có thể bị 403, lúc đó gọi lại endpoint này.

Không tự ghép kiểu sai như:

baseUrl/hash/data/file

Cách đúng là:

baseUrl/data/hash/file
baseUrl/data-saver/hash/file

Không gửi Authorization header khi tải ảnh. Docs cảnh báo nếu gửi auth header vào image server thì có thể bị reject hoặc lộ token cho node MangaDex@Home bên thứ ba.

Nếu làm app web public, không nên hotlink ảnh trực tiếp từ browser. MangaDex nói CORS không cho website khác đọc trực tiếp và nếu phục vụ user thì cần proxy ảnh qua server của bạn.

Giữ rate limit. MangaDex ghi global limit khoảng 5 request/giây/IP cho api.mangadex.org; riêng /at-home/server/{id} là 40 request/phút.

4. Nên tổ chức backend Go như này nếu làm app manga
backend/
├── main.go
├── internal/
│   ├── mangadex/
│   │   ├── client.go
│   │   ├── manga.go
│   │   ├── chapter.go
│   │   └── image.go
│   └── handler/
│       ├── manga_handler.go
│       └── chapter_handler.go

API backend của bạn có thể làm:

GET /api/manga/search?q=onepiece
GET /api/manga/{id}/chapters?lang=en
GET /api/chapter/{chapterId}/pages?quality=data-saver
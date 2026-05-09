package mangadex

import (
	"context"
	"net/url"
	"time"
)

type ChapterItem struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	Chapter  string `json:"chapter"`
	Volume   string `json:"volume"`
	Language string `json:"lang"`
}

type chapterFeedResponse struct {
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

func (c *Client) GetChapters(ctx context.Context, mangaID string, lang string, order string, limit int) ([]ChapterItem, error) {
	query := url.Values{}
	if limit <= 0 {
		limit = 50
	}
	query.Set("limit", intToString(limit))
	if lang != "" {
		query.Add("translatedLanguage[]", lang)
	}
	if order == "" {
		order = "asc"
	}
	query.Set("order[chapter]", order)

	var result chapterFeedResponse
	if err := c.getJSON(ctx, "/manga/"+mangaID+"/feed", query, 30*time.Second, &result); err != nil {
		return nil, err
	}

	chapters := make([]ChapterItem, 0, len(result.Data))
	for _, item := range result.Data {
		chapters = append(chapters, ChapterItem{
			ID:       item.ID,
			Title:    item.Attributes.Title,
			Chapter:  item.Attributes.Chapter,
			Volume:   item.Attributes.Volume,
			Language: item.Attributes.TranslatedLanguage,
		})
	}

	return chapters, nil
}

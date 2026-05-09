package mangadex

import (
	"context"
	"net/url"
	"time"
)

type MangaResult struct {
	ID    string `json:"id"`
	Title string `json:"title"`
}

type mangaSearchResponse struct {
	Result string `json:"result"`
	Data   []struct {
		ID         string `json:"id"`
		Attributes struct {
			Title map[string]string `json:"title"`
		} `json:"attributes"`
	} `json:"data"`
}

func (c *Client) SearchManga(ctx context.Context, title string, limit int) ([]MangaResult, error) {
	query := url.Values{}
	query.Set("title", title)
	if limit <= 0 {
		limit = 10
	}
	query.Set("limit", intToString(limit))

	var result mangaSearchResponse
	if err := c.getJSON(ctx, "/manga", query, 30*time.Second, &result); err != nil {
		return nil, err
	}

	items := make([]MangaResult, 0, len(result.Data))
	for _, item := range result.Data {
		title := item.Attributes.Title["en"]
		if title == "" {
			for _, v := range item.Attributes.Title {
				title = v
				break
			}
		}
		items = append(items, MangaResult{ID: item.ID, Title: title})
	}

	return items, nil
}

func intToString(v int) string {
	return fmtInt(v)
}

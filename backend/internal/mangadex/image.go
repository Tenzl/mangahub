package mangadex

import (
	"context"
	"fmt"
	"net/url"
	"time"
)

type AtHomeResponse struct {
	Result  string `json:"result"`
	BaseURL string `json:"baseUrl"`
	Chapter struct {
		Hash      string   `json:"hash"`
		Data      []string `json:"data"`
		DataSaver []string `json:"dataSaver"`
	} `json:"chapter"`
}

func (c *Client) GetAtHome(ctx context.Context, chapterID string) (AtHomeResponse, error) {
	var result AtHomeResponse
	if err := c.getJSON(ctx, "/at-home/server/"+chapterID, url.Values{}, 5*time.Minute, &result); err != nil {
		return AtHomeResponse{}, err
	}
	return result, nil
}

func (c *Client) GetChapterImages(ctx context.Context, chapterID string, quality string) ([]string, error) {
	result, err := c.GetAtHome(ctx, chapterID)
	if err != nil {
		return nil, err
	}

	files, err := selectQualityFiles(result, quality)
	if err != nil {
		return nil, err
	}

	imageURLs := make([]string, 0, len(files))
	for _, file := range files {
		imageURL := fmt.Sprintf("%s/%s/%s/%s", result.BaseURL, quality, result.Chapter.Hash, file)
		imageURLs = append(imageURLs, imageURL)
	}

	return imageURLs, nil
}

func selectQualityFiles(result AtHomeResponse, quality string) ([]string, error) {
	switch quality {
	case "data":
		return result.Chapter.Data, nil
	case "data-saver":
		return result.Chapter.DataSaver, nil
	default:
		return nil, fmt.Errorf("quality must be data or data-saver")
	}
}

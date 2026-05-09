package mangadex

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sync"
	"time"
)

const apiBase = "https://api.mangadex.org"

type Client struct {
	httpClient *http.Client
	userAgent  string
	cache      *cache
}

type cache struct {
	mu    sync.Mutex
	items map[string]cacheItem
}

type cacheItem struct {
	expires time.Time
	data    []byte
}

func NewClient(userAgent string, timeout time.Duration) *Client {
	return &Client{
		httpClient: &http.Client{Timeout: timeout},
		userAgent:  userAgent,
		cache: &cache{
			items: make(map[string]cacheItem),
		},
	}
}

func (c *Client) getJSON(ctx context.Context, path string, query url.Values, ttl time.Duration, out any) error {
	requestURL, err := buildURL(path, query)
	if err != nil {
		return err
	}

	cacheKey := "GET " + requestURL
	if ttl > 0 {
		if data, ok := c.cache.get(cacheKey); ok {
			return json.Unmarshal(data, out)
		}
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, requestURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("User-Agent", c.userAgent)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("request failed: %s\n%s", resp.Status, string(body))
	}

	if ttl > 0 {
		c.cache.set(cacheKey, body, ttl)
	}

	return json.Unmarshal(body, out)
}

func (c *Client) GetRaw(ctx context.Context, path string, query url.Values, ttl time.Duration) (int, []byte, error) {
	requestURL, err := buildURL(path, query)
	if err != nil {
		return 0, nil, err
	}

	cacheKey := "RAW " + requestURL
	if ttl > 0 {
		if data, ok := c.cache.get(cacheKey); ok {
			return http.StatusOK, data, nil
		}
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, requestURL, nil)
	if err != nil {
		return 0, nil, err
	}
	req.Header.Set("User-Agent", c.userAgent)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return resp.StatusCode, nil, err
	}

	if resp.StatusCode >= 200 && resp.StatusCode < 300 && ttl > 0 {
		c.cache.set(cacheKey, body, ttl)
	}

	return resp.StatusCode, body, nil
}

func (c *Client) GetImage(ctx context.Context, imageURL string) (*http.Response, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, imageURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", c.userAgent)

	return c.httpClient.Do(req)
}

func buildURL(path string, query url.Values) (string, error) {
	u, err := url.Parse(apiBase + path)
	if err != nil {
		return "", err
	}
	u.RawQuery = query.Encode()
	return u.String(), nil
}

func (c *cache) get(key string) ([]byte, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()

	item, ok := c.items[key]
	if !ok {
		return nil, false
	}
	if time.Now().After(item.expires) {
		delete(c.items, key)
		return nil, false
	}
	return item.data, true
}

func (c *cache) set(key string, data []byte, ttl time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.items[key] = cacheItem{
		expires: time.Now().Add(ttl),
		data:    data,
	}
}

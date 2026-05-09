# Backend + Frontend Integration Plan (MangaDex)

This plan turns the guide into a backend API plus a frontend integration layer.

## Goals
- Provide a thin backend that proxies MangaDex and applies rate limits, caching, and safe image delivery.
- Keep the frontend simple: call backend endpoints only; no direct MangaDex requests.
- Respect MangaDex policies (credit, no ads/paid service, no auth header to image nodes).

## Backend Scope
- Language: Go
- Base MangaDex API: https://api.mangadex.org
- Core flow: search manga -> get manga ID -> get chapter feed -> get at-home server -> build page URLs -> download/proxy

## Backend Project Structure
```
backend/
  main.go
  internal/
    mangadex/
      client.go
      manga.go
      chapter.go
      image.go
    handler/
      manga_handler.go
      chapter_handler.go
```

## Backend API Endpoints
- GET /api/manga/search?q={title}
  - Returns list with ID + display title
- GET /api/manga/{id}/chapters?lang=en
  - Returns chapter feed (sorted by chapter asc/desc)
- GET /api/chapter/{chapterId}/pages?quality=data-saver
  - Returns array of image URLs (baseUrl + quality + hash + filename)
- GET /api/chapter/{chapterId}/proxy?page={index}&quality=data-saver
  - Streams image bytes to frontend to avoid CORS issues

## Backend Data Shapes (Minimal)
- Manga search
  - id: string
  - title: string

- Chapter item
  - id: string
  - chapter: string
  - volume: string
  - title: string
  - lang: string

- Page list
  - pages: string[]

## Backend Implementation Notes
- Keep a shared HTTP client with timeout.
- Always send a clear User-Agent header.
- Do not send Authorization header to image nodes.
- Base URL from /at-home/server is time-limited; refresh per request or cache briefly (<= 10 min).
- Rate limits: ~5 req/s for API base; /at-home/server is 40 req/min.
- For public web app, proxy images in backend (avoid direct browser hotlink).

## Backend Steps
1. Create API client
   - GET /manga
   - GET /manga/{id}/feed
   - GET /at-home/server/{chapterId}
2. Add handlers and routes
   - /api/manga/search
   - /api/manga/{id}/chapters
   - /api/chapter/{chapterId}/pages
   - /api/chapter/{chapterId}/proxy
3. Add basic caching
   - Cache manga search and chapter feeds for short TTL (30-120s)
   - Cache at-home server response for short TTL (<= 10 min)
4. Add rate limiting middleware (per IP)
5. Add error translation (MangaDex errors -> friendly JSON)

## Frontend Integration Plan
- Service layer: create `src/app/services/backend.ts` (or extend existing `mangadex.ts` to call backend endpoints instead).
- Update pages to call backend endpoints, not MangaDex.
- Add loading + error states for search, chapter list, and reader.

## Frontend API Usage
- Search
  - GET /api/manga/search?q=one%20piece
- Chapter list
  - GET /api/manga/{id}/chapters?lang=en
- Reader pages
  - GET /api/chapter/{chapterId}/pages?quality=data-saver
  - For image display: use /api/chapter/{chapterId}/proxy?page=0&quality=data-saver

## Frontend UX Notes
- Search page: debounce input and show skeleton cards.
- Chapter list: show chapter number + optional title; allow sorting asc/desc.
- Reader: preload next 1-2 pages; show retry on load error.

## Compliance Checklist
- Show MangaDex credit in UI footer.
- If showing chapters: credit the scanlation group (if provided by MangaDex data).
- Avoid ads/paid service around MangaDex-based content.

## Open Questions
- Should we store images or only proxy on-demand?
- Which languages should be supported by default?
- Do we need pagination for chapter feeds?

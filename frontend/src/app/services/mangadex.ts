const BASE = (import.meta.env.VITE_BACKEND_BASE || "/api").replace(/\/$/, "");

/* ── Genre → MangaDex Tag UUID mapping ─────────────────── */
export const GENRE_TAG_IDS: Record<string, string> = {
  Action:        "391b0423-d847-456f-aff0-8b0cfc03066b",
  Fantasy:       "cdc58593-87dd-415e-bbc0-2ec27bf404cc",
  Romance:       "423e2eae-a7a2-4a8b-ac03-a8351462d71d",
  Horror:        "cdad7e68-1419-41dd-bdce-27753074a640",
  "Sci-Fi":      "256c8bd9-4904-4360-bf4f-508a76d67183",
  "Slice of Life":"e5301a23-ebd9-49dd-a0cb-2add944c7fe9",
  Sports:        "69964a64-2f90-4d33-beeb-e3bdfd604268",
  Mystery:       "ee968100-4191-4968-93d3-f82d72be7e46",
  Supernatural:  "eabc5b4c-6aff-42f3-b657-3e90cbd00b75",
  Isekai:        "ace04997-f6bd-436e-b261-779182193d3d",
};

/* ── Types ──────────────────────────────────────────────── */
export interface MDTag {
  id: string;
  attributes: { name: Record<string, string>; group: string };
}

export interface MDManga {
  id: string;
  type: "manga";
  attributes: {
    title: Record<string, string>;
    altTitles: Record<string, string>[];
    description: Record<string, string>;
    status: string;
    year: number | null;
    contentRating: string;
    tags: MDTag[];
    lastVolume: string | null;
    lastChapter: string | null;
  };
  relationships: Array<{
    id: string;
    type: string;
    attributes?: { fileName?: string; name?: string; biography?: Record<string, string> };
  }>;
}

export interface MDChapter {
  id: string;
  type: "chapter";
  attributes: {
    title: string | null;
    volume: string | null;
    chapter: string | null;
    pages: number;
    translatedLanguage: string;
    publishAt: string;
    readableAt: string;
    externalUrl: string | null;
  };
  relationships: Array<{ id: string; type: string; attributes?: { name?: string } }>;
}


/* ── Helpers ────────────────────────────────────────────── */
export function getMangaTitle(m: MDManga): string {
  const t = m.attributes.title;
  return t.en || t["ja-ro"] || t.ja || Object.values(t)[0] || "Unknown Title";
}

export function getMangaDescription(m: MDManga): string {
  const d = m.attributes.description;
  return d.en || d["ja-ro"] || Object.values(d)[0] || "No description available.";
}

export function getMangaCoverFileName(m: MDManga): string | null {
  const rel = m.relationships.find(r => r.type === "cover_art");
  return rel?.attributes?.fileName || null;
}

export function getMangaCoverUrl(m: MDManga, size: 256 | 512 = 512): string | null {
  const fileName = getMangaCoverFileName(m);
  if (!fileName) return null;
  return `${BASE}/manga/cover?mangaId=${m.id}&fileName=${encodeURIComponent(fileName)}&size=${size}`;
}

export function getAuthorName(m: MDManga): string {
  const author = m.relationships.find(r => r.type === "author");
  if (author?.attributes?.name) return author.attributes.name;
  const artist = m.relationships.find(r => r.type === "artist");
  return artist?.attributes?.name || "Unknown Author";
}

export function getChapterLabel(ch: MDChapter): string {
  const vol = ch.attributes.volume ? `Vol.${ch.attributes.volume} ` : "";
  const num = ch.attributes.chapter ? `Ch.${ch.attributes.chapter}` : "Oneshot";
  return `${vol}${num}`;
}

export function getPrimaryGenre(m: MDManga): string {
  const tag = m.attributes.tags.find(t => t.attributes.group === "genre" || t.attributes.group === "theme");
  const name = tag?.attributes?.name?.en || (tag ? Object.values(tag.attributes.name)[0] : "");
  return name || "Unknown";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/* ── API calls ──────────────────────────────────────────── */
async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`MangaDex ${res.status}: ${url}`);
  return res.json();
}

export function searchManga(title: string, limit = 1) {
  const url = `${BASE}/manga/search?q=${encodeURIComponent(title)}&limit=${limit}`;
  return apiFetch<{ data: MDManga[]; total: number }>(url);
}

export function getMangaChapters(mangaId: string, lang = "en", limit = 100, offset = 0) {
  const url = `${BASE}/manga/${mangaId}/chapters?limit=${limit}&offset=${offset}&lang=${lang}&order=asc`;
  return apiFetch<{ data: MDChapter[]; total: number }>(url);
}

export function getMangaById(mangaId: string) {
  const url = `${BASE}/manga/${mangaId}`;
  return apiFetch<{ data: MDManga }>(url);
}

export function getMangaByTag(tagId: string, limit = 8) {
  const url = `${BASE}/manga/by-tag?tagId=${tagId}&limit=${limit}`;
  return apiFetch<{ data: MDManga[] }>(url);
}

export function getChapterPages(chapterId: string, quality: "data" | "data-saver") {
  return apiFetch<{ pages: string[] }>(`${BASE}/chapter/${chapterId}/pages?quality=${quality}`);
}

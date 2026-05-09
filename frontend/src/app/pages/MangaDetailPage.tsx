import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { motion, useInView } from "motion/react";
import {
  ArrowLeft, BookOpen, Calendar, User, ChevronDown,
  ChevronUp, Play, Plus, Bookmark, ExternalLink, Loader2, AlertCircle,
} from "lucide-react";
import {
  getMangaById, getMangaChapters, getMangaByTag,
  getMangaTitle, getMangaDescription, getMangaCoverUrl, getAuthorName,
  getChapterLabel, formatDate,
  MDManga, MDChapter,
} from "../services/mangadex";
import { MangaCard } from "../components/MangaCard";

/* ── Skeleton ───────────────────────────────────────────── */
function Skeleton({ w = "100%", h = "20px", radius = "var(--rounded-sm)" }: { w?: string; h?: string; radius?: string }) {
  return (
    <div style={{ width: w, height: h, borderRadius: radius, backgroundColor: "var(--surface-dark-elevated)", animation: "pulse 1.5s ease-in-out infinite", flexShrink: 0 }} />
  );
}

/* ── Related card (MangaDex item) ────────────────────────── */
function RelatedCard({ manga }: { manga: MDManga }) {
  const cover = getMangaCoverUrl(manga, 256);
  const title = getMangaTitle(manga);
  const navigate = useNavigate();

  return (
    <motion.button
      onClick={() => navigate(`/manga/${manga.id}`)}
      className="flex-shrink-0"
      style={{ width: "140px", textDecoration: "none", cursor: "pointer", background: "none", border: "none", padding: 0, textAlign: "left" }}
      whileHover={{ y: -8, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
    >
      <div style={{ borderRadius: "var(--rounded-md)", aspectRatio: "2/3", overflow: "hidden", backgroundColor: "var(--surface-dark-card)", position: "relative" }}>
        {cover ? (
          <img src={cover} alt={title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
        ) : (
          <div style={{ width: "100%", height: "100%", backgroundColor: "var(--surface-dark-elevated)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <BookOpen size={28} style={{ color: "var(--on-dark-mute)" }} />
          </div>
        )}
      </div>
      <p className="truncate mt-2" style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 600, color: "var(--on-dark)", lineHeight: 1.3 }}>{title}</p>
      <p style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--body-dark)", marginTop: "2px", textTransform: "capitalize" }}>{manga.attributes.status}</p>
    </motion.button>
  );
}

/* ── Chapter row ─────────────────────────────────────────── */
function ChapterRow({ chapter, onRead }: { chapter: MDChapter; onRead: () => void }) {
  const group = chapter.relationships.find(r => r.type === "scanlation_group");
  const label = getChapterLabel(chapter);
  const title = chapter.attributes.title || "";
  const date = formatDate(chapter.attributes.publishAt);
  const isExternal = !!chapter.attributes.externalUrl;

  return (
    <div
      className="flex items-center justify-between gap-4"
      style={{
        padding: "var(--spacing-sm) var(--spacing-md)",
        borderBottom: "1px solid var(--hairline-dark)",
        transition: "background 0.18s",
      }}
      onMouseEnter={e => (e.currentTarget.style.backgroundColor = "var(--surface-dark-elevated)")}
      onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 600, color: "var(--primary)", whiteSpace: "nowrap", flexShrink: 0 }}>{label}</span>
        {title && (
          <span className="truncate" style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--body-dark)" }}>{title}</span>
        )}
        {group?.attributes?.name && (
          <span className="hidden md:block truncate" style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--mute-dark)" }}>{group.attributes.name}</span>
        )}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className="hidden sm:block" style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--mute-dark)" }}>{date}</span>
        {isExternal ? (
          <motion.a
            href={chapter.attributes.externalUrl!}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5"
            style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 600, color: "var(--primary)", textDecoration: "none", border: "1px solid var(--primary)", borderRadius: "var(--rounded-full)", padding: "5px 14px" }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            <ExternalLink size={11} /> Read
          </motion.a>
        ) : (
          <motion.button
            onClick={onRead}
            className="flex items-center gap-1.5"
            style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 600, color: "var(--on-dark)", backgroundColor: "var(--primary)", border: "none", borderRadius: "var(--rounded-full)", padding: "5px 14px", cursor: "pointer" }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            <Play size={11} fill="currentColor" stroke="none" /> Read
          </motion.button>
        )}
      </div>
    </div>
  );
}

/* ── Main Detail Page ────────────────────────────────────── */

export function MangaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [mdManga, setMdManga] = useState<MDManga | null>(null);
  const [chapters, setChapters] = useState<MDChapter[]>([]);
  const [related, setRelated] = useState<MDManga[]>([]);
  const [loading, setLoading] = useState(true);
  const [chaptersLoading, setChaptersLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [sortDesc, setSortDesc] = useState(true);

  const chaptersRef = useRef<HTMLDivElement>(null);
  const relatedRef = useRef<HTMLDivElement>(null);
  const chaptersInView = useInView(chaptersRef, { once: true, amount: 0.05 });
  const relatedInView = useInView(relatedRef, { once: true, amount: 0.05 });

  useEffect(() => {
    if (!id) { setError("Manga not found."); setLoading(false); return; }
    let cancelled = false;
    window.scrollTo(0, 0);

    async function load() {
      setLoading(true);
      setMdManga(null);
      setChapters([]);
      setRelated([]);
      setChaptersLoading(true);
      setRelatedLoading(true);
      setError(null);
      setShowAll(false);
      setDescExpanded(false);

      try {
        const res = await getMangaById(id);
        if (cancelled) return;

        const manga = res.data;
        setMdManga(manga);
        setLoading(false);

        // Load chapters
        getMangaChapters(manga.id, "en", 100).then(r => {
          if (!cancelled) { setChapters(r.data || []); setChaptersLoading(false); }
        }).catch(() => { if (!cancelled) setChaptersLoading(false); });

        // Load related by genre tag
        const genreTag = manga.attributes.tags.find(t => t.attributes.group === "genre" || t.attributes.group === "theme");
        const tagId = genreTag?.id;
        if (tagId) {
          getMangaByTag(tagId, 10).then(r => {
            if (!cancelled) {
              setRelated((r.data || []).filter(m => m.id !== manga.id).slice(0, 8));
              setRelatedLoading(false);
            }
          }).catch(() => { if (!cancelled) setRelatedLoading(false); });
        } else {
          setRelatedLoading(false);
        }
      } catch {
        if (!cancelled) { setError("Failed to load manga. Please check your connection."); setLoading(false); }
      }
    }

    load();
    return () => { cancelled = true; };
    }, [id]);

  const cover = mdManga ? getMangaCoverUrl(mdManga, 512) : null;
  const title = mdManga ? getMangaTitle(mdManga) : "";
  const description = mdManga ? getMangaDescription(mdManga) : "";
  const author = mdManga ? getAuthorName(mdManga) : "";
  const status = mdManga?.attributes.status ?? "";
  const year = mdManga?.attributes.year ?? null;
  const contentRating = mdManga?.attributes.contentRating ?? "";
  const lastChapter = mdManga?.attributes.lastChapter ?? "";
  const tags = mdManga?.attributes.tags.filter(t => t.attributes.group === "genre" || t.attributes.group === "theme").slice(0, 8) ?? [];
  const primaryTag = tags[0]?.attributes?.name?.en || (tags[0] ? Object.values(tags[0].attributes.name)[0] : "");

  const sortedChapters = sortDesc ? [...chapters].reverse() : chapters;
  const visibleChapters = showAll ? sortedChapters : sortedChapters.slice(0, 20);

  const firstChapter = chapters[0];

  const handleReadChapter = (chapterId: string, chapterNum: string | null, externalUrl?: string | null) => {
    navigate(`/read/${chapterId}`, {
      state: { mangaTitle: title, chapterNum, mangaId: id, chapters, externalUrl }
    });
  };

  const statusColor = status === "ongoing" ? "#4ade80" : status === "completed" ? "var(--on-dark-mute)" : "var(--commerce)";

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--canvas-dark)" }}>
      {/* ── Sticky top nav ─────────────────────────────── */}
      <div
        className="sticky top-0 z-40 flex items-center gap-3"
        style={{
          height: "56px",
          padding: "0 var(--spacing-xxl)",
          backgroundColor: "rgba(0,0,0,0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--hairline-dark)",
        }}
      >
        <motion.button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2"
          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--on-dark)", padding: "0" }}
          whileHover={{ x: -3 }}
          transition={{ duration: 0.18 }}
        >
          <ArrowLeft size={18} />
          <span style={{ fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 500, color: "var(--body-dark)" }}>Back</span>
        </motion.button>
        {title && (
          <>
            <span style={{ color: "var(--hairline-dark)" }}>·</span>
            <span className="truncate" style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--on-dark)", maxWidth: "400px" }}>{title}</span>
          </>
        )}
      </div>

      {/* ── Hero Banner ────────────────────────────────── */}
      <div className="relative overflow-hidden" style={{ minHeight: "520px" }}>
        {/* Blurred backdrop */}
        <div className="absolute inset-0" style={{ overflow: "hidden" }}>
          {cover ? (
            <img src={cover} alt="" aria-hidden className="w-full h-full object-cover" style={{ filter: "blur(48px)", transform: "scale(1.25)", opacity: 0.55 }} />
          ) : (
            <div style={{ width: "100%", height: "100%", backgroundColor: "var(--surface-dark-elevated)" }} />
          )}
          {/* Gradient overlays */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.7) 60%, var(--canvas-dark) 100%)" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(0,0,0,0.6) 0%, transparent 60%)" }} />
        </div>

        {/* Content */}
        <div
          className="relative flex flex-col md:flex-row gap-8"
          style={{ padding: "var(--spacing-xxl)", paddingTop: "var(--spacing-section)", maxWidth: "1100px" }}
        >
          {/* Cover art card */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="flex-shrink-0"
            style={{ width: "200px", alignSelf: "flex-start" }}
          >
            <div style={{ borderRadius: "var(--rounded-md)", aspectRatio: "2/3", overflow: "hidden", boxShadow: "0 32px 64px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.07)", backgroundColor: "var(--surface-dark-card)" }}>
              {loading ? (
                <Skeleton w="100%" h="100%" radius="var(--rounded-md)" />
              ) : cover ? (
                <img src={cover} alt={title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "var(--surface-dark-elevated)" }}>
                  <BookOpen size={48} style={{ color: "var(--on-dark-mute)" }} />
                </div>
              )}
            </div>
            {/* Rating badge below cover */}
            {!loading && mdManga && (
              <div className="flex items-center justify-center gap-2 mt-3">
                <BookOpen size={14} style={{ color: "var(--body-dark)" }} />
                <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 600, color: "var(--body-dark)" }}>Ch. {lastChapter || "—"}</span>
                {contentRating && (
                  <span style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--body-dark)" }}>{contentRating}</span>
                )}
              </div>
            )}
          </motion.div>

          {/* Info */}
          <motion.div
            className="flex-1 min-w-0"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            {loading ? (
              <div className="flex flex-col gap-3">
                <Skeleton w="60%" h="48px" />
                <Skeleton w="40%" h="20px" />
                <Skeleton w="80%" h="16px" />
                <Skeleton w="70%" h="16px" />
                <Skeleton w="50%" h="16px" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-start gap-4">
                <div className="flex items-center gap-2" style={{ color: "var(--commerce)" }}>
                  <AlertCircle size={20} />
                  <span style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--body-dark)" }}>{error}</span>
                </div>
                <button onClick={() => navigate(-1)} style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--primary)", background: "none", border: "none", cursor: "pointer" }}>← Go back</button>
              </div>
            ) : (
              <>
                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {tags.map(tag => (
                    <span key={tag.id} style={{ fontFamily: "var(--font-body)", fontSize: "11px", fontWeight: 500, color: "var(--body-dark)", border: "1px solid var(--hairline-dark)", borderRadius: "var(--rounded-full)", padding: "3px 10px" }}>
                      {tag.attributes.name.en || Object.values(tag.attributes.name)[0]}
                    </span>
                  ))}
                </div>

                {/* Title */}
                <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "clamp(28px, 4vw, 46px)", color: "var(--on-dark)", lineHeight: 1.1, letterSpacing: "-0.2px", marginBottom: "var(--spacing-sm)" }}>
                  {title}
                </h1>

                {/* Meta */}
                <div className="flex flex-wrap items-center gap-4 mb-5" style={{ marginBottom: "var(--spacing-lg)" }}>
                  {author && (
                    <div className="flex items-center gap-1.5">
                      <User size={13} style={{ color: "var(--body-dark)" }} />
                      <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--body-dark)" }}>{author}</span>
                    </div>
                  )}
                  {year && (
                    <div className="flex items-center gap-1.5">
                      <Calendar size={13} style={{ color: "var(--body-dark)" }} />
                      <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--body-dark)" }}>{year}</span>
                    </div>
                  )}
                  {status && (
                    <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 600, color: statusColor, backgroundColor: `${statusColor}22`, borderRadius: "var(--rounded-full)", padding: "3px 12px", textTransform: "capitalize" }}>
                      {status}
                    </span>
                  )}
                  {lastChapter && (
                    <div className="flex items-center gap-1.5">
                      <BookOpen size={13} style={{ color: "var(--body-dark)" }} />
                      <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--body-dark)" }}>Ch. {lastChapter}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                {description && (
                  <div style={{ marginBottom: "var(--spacing-xl)" }}>
                    <p style={{
                      fontFamily: "var(--font-body)",
                      fontSize: "15px",
                      lineHeight: 1.7,
                      color: "var(--body-dark)",
                      display: descExpanded ? "block" : "-webkit-box",
                      WebkitLineClamp: descExpanded ? undefined : 4,
                      WebkitBoxOrient: "vertical",
                      overflow: descExpanded ? "visible" : "hidden",
                    }}>
                      {description}
                    </p>
                    <button
                      onClick={() => setDescExpanded(!descExpanded)}
                      className="flex items-center gap-1 mt-2"
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--primary)", fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 500, padding: 0 }}
                    >
                      {descExpanded ? <><ChevronUp size={14} /> Show less</> : <><ChevronDown size={14} /> Show more</>}
                    </button>
                  </div>
                )}

                {/* CTA Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  {firstChapter && !chaptersLoading ? (
                    <motion.button
                      className="flex items-center gap-2"
                      style={{ fontFamily: "var(--font-body)", fontSize: "16px", fontWeight: 700, letterSpacing: "0.3px", color: "var(--on-dark)", backgroundColor: "var(--primary)", borderRadius: "var(--rounded-full)", padding: "12px 28px", height: "46px", border: "none", cursor: "pointer" }}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleReadChapter(firstChapter.id, firstChapter.attributes.chapter, firstChapter.attributes.externalUrl)}
                    >
                      <Play size={15} fill="currentColor" stroke="none" />
                      Read Chapter 1
                    </motion.button>
                  ) : chaptersLoading ? (
                    <div className="flex items-center gap-2" style={{ height: "46px", padding: "0 20px", borderRadius: "var(--rounded-full)", backgroundColor: "var(--surface-dark-elevated)" }}>
                      <Loader2 size={15} style={{ color: "var(--body-dark)", animation: "spin 1s linear infinite" }} />
                      <span style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--body-dark)" }}>Loading chapters...</span>
                    </div>
                  ) : null}
                  <motion.button
                    className="flex items-center gap-2"
                    style={{ fontFamily: "var(--font-body)", fontSize: "15px", fontWeight: 600, color: "var(--on-dark)", backgroundColor: "transparent", border: "1px solid var(--hairline-dark)", borderRadius: "var(--rounded-full)", padding: "12px 24px", height: "46px", cursor: "pointer" }}
                    whileHover={{ scale: 1.04, backgroundColor: "rgba(255,255,255,0.06)" }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Bookmark size={14} /> Add to List
                  </motion.button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </div>

      {/* ── Chapters ────────────────────────────────────── */}
      {!error && (
        <motion.div
          ref={chaptersRef}
          initial={{ opacity: 0, y: 40 }}
          animate={chaptersInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ padding: "var(--spacing-xxl)", paddingTop: 0, maxWidth: "1100px", position: "relative" }}
        >
          <div className="flex items-center justify-between mb-5" style={{ marginTop: "var(--spacing-section)" }}>
            <div className="flex items-center gap-3">
              <BookOpen size={20} style={{ color: "var(--primary)" }} />
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "22px", color: "var(--on-dark)" }}>
                Chapters {chapters.length > 0 && <span style={{ color: "var(--body-dark)", fontSize: "16px" }}>({chapters.length})</span>}
              </h2>
            </div>
            {chapters.length > 0 && (
              <motion.button
                onClick={() => setSortDesc(!sortDesc)}
                className="flex items-center gap-2"
                style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--body-dark)", background: "none", border: "1px solid var(--hairline-dark)", borderRadius: "var(--rounded-full)", padding: "6px 14px", cursor: "pointer" }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
              >
                {sortDesc ? "Newest first" : "Oldest first"}
                {sortDesc ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </motion.button>
            )}
          </div>

          <div style={{ borderRadius: "var(--rounded-md)", border: "1px solid var(--hairline-dark)", overflow: "hidden" }}>
            {chaptersLoading ? (
              <div className="flex flex-col gap-0">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} style={{ padding: "var(--spacing-sm) var(--spacing-md)", borderBottom: "1px solid var(--hairline-dark)", display: "flex", gap: "12px", alignItems: "center" }}>
                    <Skeleton w="60px" h="14px" />
                    <Skeleton w="200px" h="14px" />
                    <div style={{ flex: 1 }} />
                    <Skeleton w="70px" h="28px" radius="var(--rounded-full)" />
                  </div>
                ))}
              </div>
            ) : chapters.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12">
                <BookOpen size={36} style={{ color: "var(--on-dark-mute)" }} />
                <p style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--body-dark)" }}>No English chapters available.</p>
                <button
                  onClick={() => navigate("/")}
                  style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--primary)", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}
                >
                  <ExternalLink size={12} /> Back to Home
                </button>
              </div>
            ) : (
              <>
                {visibleChapters.map(ch => (
                  <ChapterRow
                    key={ch.id}
                    chapter={ch}
                    onRead={() => handleReadChapter(ch.id, ch.attributes.chapter, ch.attributes.externalUrl)}
                  />
                ))}
                {sortedChapters.length > 20 && (
                  <div className="flex justify-center" style={{ padding: "var(--spacing-md)" }}>
                    <motion.button
                      onClick={() => setShowAll(!showAll)}
                      className="flex items-center gap-2"
                      style={{ fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 500, color: "var(--primary)", background: "none", border: "1px solid var(--primary)", borderRadius: "var(--rounded-full)", padding: "8px 24px", cursor: "pointer" }}
                      whileHover={{ scale: 1.04, backgroundColor: "rgba(0,112,209,0.1)" }}
                      whileTap={{ scale: 0.97 }}
                    >
                      {showAll ? <><ChevronUp size={14} /> Show less</> : <><ChevronDown size={14} /> Show all {sortedChapters.length} chapters</>}
                    </motion.button>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      )}

      {/* ── Related manga ────────────────────────────────── */}
      {!error && (
        <motion.div
          ref={relatedRef}
          initial={{ opacity: 0, y: 40 }}
          animate={relatedInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ padding: "var(--spacing-xxl)", paddingTop: 0, maxWidth: "1100px", marginBottom: "var(--spacing-section)", position: "relative" }}
        >
          <div className="flex items-center gap-3 mb-5" style={{ marginTop: "var(--spacing-section)" }}>
            <BookOpen size={20} style={{ color: "var(--ps-plus-gold-start)" }} />
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "22px", color: "var(--on-dark)" }}>
              More like this
              {primaryTag && <span style={{ color: "var(--body-dark)", fontSize: "16px" }}> · {primaryTag}</span>}
            </h2>
          </div>

          {relatedLoading ? (
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex-shrink-0" style={{ width: "140px" }}>
                  <Skeleton w="140px" h="210px" radius="var(--rounded-md)" />
                  <div className="mt-2 flex flex-col gap-1.5">
                    <Skeleton w="100%" h="12px" />
                    <Skeleton w="60%" h="10px" />
                  </div>
                </div>
              ))}
            </div>
          ) : related.length === 0 ? (
            <p style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--body-dark)" }}>No related manga found.</p>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: "none" }}>
              {related.map(m => <RelatedCard key={m.id} manga={m} />)}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
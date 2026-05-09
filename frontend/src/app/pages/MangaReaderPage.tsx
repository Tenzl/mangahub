import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft, ChevronLeft, ChevronRight, Loader2,
  AlertCircle, BookOpen, Settings2, X,
} from "lucide-react";
import { getChapterPages, MDChapter, getChapterLabel } from "../services/mangadex";

interface LocationState {
  mangaTitle?: string;
  chapterNum?: string | null;
  mangaId?: string;
  chapters?: MDChapter[];
  externalUrl?: string | null;
}

/* ── Page image ─────────────────────────────────────────── */
function PageImage({ src, pageNum }: { src: string; pageNum: number }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div style={{ position: "relative", width: "100%", display: "flex", justifyContent: "center" }}>
      {!loaded && !error && (
        <div
          style={{
            width: "100%",
            maxWidth: "800px",
            height: "480px",
            backgroundColor: "var(--surface-dark-elevated)",
            borderRadius: "var(--rounded-sm)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        >
          <Loader2 size={24} style={{ color: "var(--on-dark-mute)", animation: "spin 1s linear infinite" }} />
        </div>
      )}
      {error && (
        <div
          style={{
            width: "100%",
            maxWidth: "800px",
            height: "200px",
            backgroundColor: "var(--surface-dark-elevated)",
            borderRadius: "var(--rounded-sm)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <AlertCircle size={24} style={{ color: "var(--commerce)" }} />
          <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--body-dark)" }}>Page {pageNum} failed to load</span>
        </div>
      )}
      <img
        src={src}
        alt={`Page ${pageNum}`}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => { setLoaded(true); setError(true); }}
        style={{
          display: loaded && !error ? "block" : "none",
          width: "100%",
          maxWidth: "800px",
          height: "auto",
        }}
        draggable={false}
      />
    </div>
  );
}

/* ── Settings panel ─────────────────────────────────────── */
function SettingsPanel({ onClose, quality, onQuality }: { onClose: () => void; quality: "data" | "data-saver"; onQuality: (q: "data" | "data-saver") => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      style={{
        position: "absolute",
        top: "calc(100% + 8px)",
        right: 0,
        backgroundColor: "var(--surface-dark-elevated)",
        borderRadius: "var(--rounded-md)",
        border: "1px solid var(--hairline-dark)",
        padding: "var(--spacing-md)",
        zIndex: 50,
        minWidth: "220px",
        boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 600, color: "var(--on-dark)" }}>Reader Settings</span>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--body-dark)" }}>
          <X size={14} />
        </button>
      </div>
      <div>
        <p style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--mute-dark)", marginBottom: "8px", letterSpacing: "0.4px" }}>IMAGE QUALITY</p>
        <div className="flex flex-col gap-2">
          {([["data-saver", "Data Saver (Faster)"], ["data", "Original Quality"]] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => onQuality(val)}
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "13px",
                color: quality === val ? "var(--on-dark)" : "var(--body-dark)",
                backgroundColor: quality === val ? "rgba(0,112,209,0.18)" : "transparent",
                border: quality === val ? "1px solid var(--primary)" : "1px solid transparent",
                borderRadius: "var(--rounded-sm)",
                padding: "6px 12px",
                cursor: "pointer",
                textAlign: "left",
                transition: "all 0.15s",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ── Main Reader Page ────────────────────────────────────── */

export function MangaReaderPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: LocationState };

  const mangaTitle = state?.mangaTitle ?? "Manga";
  const chapterNum = state?.chapterNum ?? null;
  const mangaId = state?.mangaId;
  const allChapters: MDChapter[] = state?.chapters ?? [];
  const currentChapter = allChapters.find(c => c.id === chapterId);
  const externalUrl = state?.externalUrl ?? currentChapter?.attributes.externalUrl ?? null;

  const [pages, setPages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quality, setQuality] = useState<"data" | "data-saver">("data-saver");
  const [showSettings, setShowSettings] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();

  // Current chapter index in the list
  const currentIdx = allChapters.findIndex(c => c.id === chapterId);
  const prevChapter = currentIdx > 0 ? allChapters[currentIdx - 1] : null;
  const nextChapter = currentIdx >= 0 && currentIdx < allChapters.length - 1 ? allChapters[currentIdx + 1] : null;

  // Auto-hide header on scroll
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastScrollY.current + 10) {
        setHeaderVisible(false);
      } else if (y < lastScrollY.current - 5) {
        setHeaderVisible(true);
      }
      lastScrollY.current = y;

      // Estimate current page from scroll position
      if (containerRef.current) {
        const imgs = containerRef.current.querySelectorAll("img");
        for (let i = imgs.length - 1; i >= 0; i--) {
          const rect = imgs[i].getBoundingClientRect();
          if (rect.top <= window.innerHeight / 2) {
            setCurrentPage(i + 1);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Show header on mouse near top
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (e.clientY < 80) setHeaderVisible(true);
  }, []);
  useEffect(() => {
    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, [handleMouseMove]);

  // Fetch chapter pages
  useEffect(() => {
    if (!chapterId) return;
    let cancelled = false;
    window.scrollTo(0, 0);
    setLoading(true);
    setError(null);
    setPages([]);
    setCurrentPage(1);

    getChapterPages(chapterId, quality)
      .then(data => {
        if (cancelled) return;
        setPages(data.pages || []);
        setLoading(false);
      })
      .catch(err => {
        if (!cancelled) { setError("Failed to load chapter. Please try again."); setLoading(false); }
      });

    return () => { cancelled = true; };
  }, [chapterId, quality]);

  const goToChapter = (chapter: MDChapter) => {
    navigate(`/read/${chapter.id}`, {
      state: { mangaTitle, chapterNum: chapter.attributes.chapter, mangaId, chapters: allChapters }
    });
  };

  const chapterLabel = chapterNum ? `Chapter ${chapterNum}` : "Chapter";

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#0a0a0a" }}>
      {/* ── Sticky header ─────────────────────────────── */}
      <motion.div
        animate={{ y: headerVisible ? 0 : -72, opacity: headerVisible ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-3"
        style={{
          height: "56px",
          padding: "0 var(--spacing-lg)",
          backgroundColor: "rgba(0,0,0,0.92)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--hairline-dark)",
        }}
      >
        {/* Left: back + manga info */}
        <div className="flex items-center gap-3 min-w-0">
          <motion.button
            onClick={() => mangaId ? navigate(`/manga/${mangaId}`) : navigate(-1)}
            className="flex items-center gap-2 flex-shrink-0"
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--on-dark)" }}
            whileHover={{ x: -3 }}
            transition={{ duration: 0.18 }}
          >
            <ArrowLeft size={18} />
          </motion.button>
          <div className="min-w-0">
            <p className="truncate" style={{ fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 600, color: "var(--on-dark)", lineHeight: 1.2 }}>{mangaTitle}</p>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--body-dark)", lineHeight: 1.2 }}>{chapterLabel}</p>
          </div>
        </div>

        {/* Center: prev / next chapter nav */}
        <div className="flex items-center gap-2">
          <motion.button
            onClick={() => prevChapter && goToChapter(prevChapter)}
            disabled={!prevChapter}
            className="flex items-center gap-1.5"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "12px",
              fontWeight: 500,
              color: prevChapter ? "var(--on-dark)" : "var(--on-dark-mute)",
              backgroundColor: "var(--surface-dark-elevated)",
              border: "1px solid var(--hairline-dark)",
              borderRadius: "var(--rounded-full)",
              padding: "6px 14px",
              cursor: prevChapter ? "pointer" : "default",
            }}
            whileHover={prevChapter ? { scale: 1.04 } : {}}
            whileTap={prevChapter ? { scale: 0.96 } : {}}
          >
            <ChevronLeft size={13} /> Prev
          </motion.button>
          <motion.button
            onClick={() => nextChapter && goToChapter(nextChapter)}
            disabled={!nextChapter}
            className="flex items-center gap-1.5"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "12px",
              fontWeight: 500,
              color: nextChapter ? "var(--on-dark)" : "var(--on-dark-mute)",
              backgroundColor: "var(--surface-dark-elevated)",
              border: "1px solid var(--hairline-dark)",
              borderRadius: "var(--rounded-full)",
              padding: "6px 14px",
              cursor: nextChapter ? "pointer" : "default",
            }}
            whileHover={nextChapter ? { scale: 1.04 } : {}}
            whileTap={nextChapter ? { scale: 0.96 } : {}}
          >
            Next <ChevronRight size={13} />
          </motion.button>
        </div>

        {/* Right: page counter + settings */}
        <div className="flex items-center gap-3 flex-shrink-0 relative">
          {pages.length > 0 && (
            <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--body-dark)" }}>
              {currentPage} / {pages.length}
            </span>
          )}
          <motion.button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center justify-center"
            style={{ width: "32px", height: "32px", borderRadius: "var(--rounded-md)", backgroundColor: "var(--surface-dark-elevated)", border: "1px solid var(--hairline-dark)", cursor: "pointer", color: "var(--body-dark)" }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
          >
            <Settings2 size={14} />
          </motion.button>
          <AnimatePresence>
            {showSettings && (
              <SettingsPanel
                onClose={() => setShowSettings(false)}
                quality={quality}
                onQuality={(q) => { setQuality(q); setShowSettings(false); }}
              />
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ── Page content ──────────────────────────────── */}
      <div ref={containerRef} style={{ paddingTop: "56px" }}>
        {loading && (
          <div className="flex flex-col items-center justify-center gap-4" style={{ minHeight: "80vh" }}>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
              <BookOpen size={36} style={{ color: "var(--primary)" }} />
            </motion.div>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--body-dark)" }}>Loading chapter pages...</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center gap-4" style={{ minHeight: "80vh" }}>
            <AlertCircle size={40} style={{ color: "var(--commerce)" }} />
            <p style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--body-dark)" }}>{error}</p>
            <motion.button
              onClick={() => window.location.reload()}
              style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--on-dark)", backgroundColor: "var(--primary)", borderRadius: "var(--rounded-full)", padding: "10px 24px", border: "none", cursor: "pointer" }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              Try again
            </motion.button>
          </div>
        )}

        {!loading && !error && pages.length > 0 && (
          <div
            className="flex flex-col"
            style={{ maxWidth: "800px", margin: "0 auto", gap: "2px", padding: "0 var(--spacing-md) var(--spacing-section)" }}
          >
            {pages.map((src, i) => (
              <motion.div
                key={src}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.4, delay: Math.min(i * 0.03, 0.3) }}
              >
                <PageImage src={src} pageNum={i + 1} />
              </motion.div>
            ))}

            {/* End of chapter CTA */}
            <div
              className="flex flex-col items-center gap-4 py-12"
              style={{ borderTop: "1px solid var(--hairline-dark)", marginTop: "var(--spacing-lg)" }}
            >
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "20px", color: "var(--on-dark)" }}>End of {chapterLabel}</p>
              <div className="flex items-center gap-3 flex-wrap justify-center">
                {prevChapter && (
                  <motion.button
                    onClick={() => goToChapter(prevChapter)}
                    className="flex items-center gap-2"
                    style={{ fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 500, color: "var(--on-dark)", backgroundColor: "transparent", border: "1px solid var(--hairline-dark)", borderRadius: "var(--rounded-full)", padding: "10px 22px", cursor: "pointer" }}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <ChevronLeft size={14} /> {prevChapter ? getChapterLabel(prevChapter) : "Prev"}
                  </motion.button>
                )}
                <motion.button
                  onClick={() => mangaId ? navigate(`/manga/${mangaId}`) : navigate(-1)}
                  style={{ fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 500, color: "var(--body-dark)", backgroundColor: "transparent", border: "1px solid var(--hairline-dark)", borderRadius: "var(--rounded-full)", padding: "10px 22px", cursor: "pointer" }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                >
                  Chapter List
                </motion.button>
                {nextChapter && (
                  <motion.button
                    onClick={() => goToChapter(nextChapter)}
                    className="flex items-center gap-2"
                    style={{ fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 700, color: "var(--on-dark)", backgroundColor: "var(--primary)", border: "none", borderRadius: "var(--rounded-full)", padding: "10px 22px", cursor: "pointer" }}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    {nextChapter ? getChapterLabel(nextChapter) : "Next"} <ChevronRight size={14} />
                  </motion.button>
                )}
              </div>
            </div>
          </div>
        )}

        {!loading && !error && pages.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-4" style={{ minHeight: "60vh" }}>
            <AlertCircle size={40} style={{ color: "var(--commerce)" }} />
            <p style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--body-dark)" }}>
              This chapter is hosted externally.
            </p>
            {externalUrl ? (
              <motion.a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2"
                style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--on-dark)", backgroundColor: "var(--primary)", borderRadius: "var(--rounded-full)", padding: "10px 24px", border: "none", cursor: "pointer", textDecoration: "none" }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
              >
                Open external
              </motion.a>
            ) : (
              <motion.button
                onClick={() => navigate(-1)}
                style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--on-dark)", backgroundColor: "var(--primary)", borderRadius: "var(--rounded-full)", padding: "10px 24px", border: "none", cursor: "pointer" }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
              >
                Back
              </motion.button>
            )}
          </div>
        )}
      </div>

      {/* ── Floating page progress bar ─────────────────── */}
      {pages.length > 0 && (
        <div
          className="fixed bottom-0 left-0 right-0"
          style={{ height: "3px", backgroundColor: "rgba(255,255,255,0.1)", zIndex: 40 }}
        >
          <motion.div
            style={{
              height: "100%",
              background: `linear-gradient(to right, var(--primary), var(--link-dark))`,
              transformOrigin: "left",
            }}
            animate={{ width: `${(currentPage / pages.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      )}
    </div>
  );
}

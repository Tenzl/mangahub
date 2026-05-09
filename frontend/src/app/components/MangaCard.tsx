import { useRef } from "react";
import { BookOpen } from "lucide-react";
import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { MDManga, getMangaCoverUrl, getMangaTitle, getPrimaryGenre } from "../services/mangadex";

interface MangaCardProps {
  manga: MDManga;
  size?: "sm" | "md" | "lg";
  index?: number;
  badge?: "hot" | "new";
}

export function MangaCard({ manga, size = "md", index = 0, badge }: MangaCardProps) {
  const widthMap = { sm: "160px", md: "200px", lg: "240px" };
  const navigate = useNavigate();
  const pointerDown = useRef<{ x: number; y: number } | null>(null);
  const title = getMangaTitle(manga);
  const cover = getMangaCoverUrl(manga, 512);
  const genre = getPrimaryGenre(manga);
  const lastChapter = manga.attributes.lastChapter || "—";
  const status = manga.attributes.status || "unknown";

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerDown.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerDown.current) return;
    const dx = Math.abs(e.clientX - pointerDown.current.x);
    const dy = Math.abs(e.clientY - pointerDown.current.y);
    if (dx < 8 && dy < 8) navigate(`/manga/${manga.id}`);
    pointerDown.current = null;
  };

  return (
    <motion.div
      className="group flex-shrink-0"
      style={{ width: widthMap[size], cursor: "pointer" }}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -10, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {/* Cover */}
      <div
        className="relative overflow-hidden"
        style={{
          borderRadius: "var(--rounded-md)",
          aspectRatio: "2 / 3",
          backgroundColor: "var(--surface-dark-card)",
        }}
      >
        {cover ? (
          <img
            src={cover}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            draggable={false}
          />
        ) : (
          <div
            className="w-full h-full"
            style={{ backgroundColor: "var(--surface-dark-elevated)" }}
          />
        )}

        {/* Gradient overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)",
          }}
        />

        {/* Top badges */}
        <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
          {badge === "hot" && (
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.07 + 0.25, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.4px",
                color: "var(--on-dark)",
                backgroundColor: "var(--commerce)",
                borderRadius: "var(--rounded-full)",
                padding: "3px 8px",
                lineHeight: 1.4,
                display: "inline-block",
              }}
            >
              HOT
            </motion.span>
          )}
          {badge === "new" && (
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.07 + 0.25, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.4px",
                color: "var(--on-dark)",
                backgroundColor: "var(--primary)",
                borderRadius: "var(--rounded-full)",
                padding: "3px 8px",
                lineHeight: 1.4,
                display: "inline-block",
              }}
            >
              NEW
            </motion.span>
          )}
        </div>

        {/* Bottom meta */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span style={{ fontFamily: "var(--font-body)", fontSize: "10px", fontWeight: 700, color: "var(--on-dark)", letterSpacing: "0.4px" }}>
              {manga.attributes.contentRating}
            </span>
          </div>
          <div className="flex items-center gap-1" style={{ color: "var(--on-dark-mute)" }}>
            <BookOpen size={10} />
            <span style={{ fontFamily: "var(--font-body)", fontSize: "10px" }}>{lastChapter}</span>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="mt-2 px-0.5">
        <h3
          className="truncate"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "13px",
            fontWeight: 600,
            color: "var(--on-dark)",
            lineHeight: 1.25,
          }}
        >
          {title}
        </h3>
        <div className="flex items-center gap-1.5 mt-1">
          <span style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--body-dark)" }}>
            {genre}
          </span>
          <span style={{ width: "3px", height: "3px", borderRadius: "50%", backgroundColor: "var(--on-dark-mute)", flexShrink: 0 }} />
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "11px",
              color: status === "ongoing" ? "#4ade80" : status === "completed" ? "var(--on-dark-mute)" : "var(--commerce)",
            }}
          >
            {status}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

import { useRef } from "react";
import { Play, Plus, BookOpen, Clock } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useNavigate } from "react-router";
import { MDManga, getMangaTitle, getMangaDescription, getMangaCoverUrl, getAuthorName } from "../services/mangadex";

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
  },
};

interface HeroSectionProps {
  manga: MDManga | null;
  loading?: boolean;
}

export function HeroSection({ manga, loading }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);

  const title = manga ? getMangaTitle(manga) : "";
  const subtitle = manga?.attributes.originalLanguage?.toUpperCase() || "";
  const cover = manga ? getMangaCoverUrl(manga, 512) : null;
  const synopsis = manga ? getMangaDescription(manga) : "";
  const author = manga ? getAuthorName(manga) : "";
  const year = manga?.attributes.year || null;
  const status = manga?.attributes.status || "";
  const lastChapter = manga?.attributes.lastChapter || "—";
  const contentRating = manga?.attributes.contentRating || "";
  const tags = manga?.attributes.tags.filter(t => t.attributes.group === "genre" || t.attributes.group === "theme").slice(0, 4) || [];

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden"
      style={{
        height: "calc(100vh - 64px)",
        minHeight: "560px",
        maxHeight: "820px",
      }}
    >
      <motion.div
        className="absolute inset-x-0 w-full pointer-events-none"
        style={{ y: bgY, height: "130%", top: "-15%" }}
      >
        {cover && (
          <img
            src={cover}
            alt={title}
            className="w-full h-full object-cover"
            style={{ objectPosition: "center 20%" }}
          />
        )}
      </motion.div>

      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, rgba(0,0,0,0.94) 0%, rgba(0,0,0,0.72) 45%, rgba(0,0,0,0.15) 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, var(--canvas-dark) 0%, transparent 38%)",
        }}
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative h-full flex flex-col justify-end"
        style={{
          padding: "var(--spacing-xxl)",
          paddingBottom: "72px",
          maxWidth: "640px",
        }}
      >
        <motion.div variants={itemVariants} className="mb-4">
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.4px",
              color: "var(--on-dark)",
              backgroundColor: "var(--primary)",
              borderRadius: "var(--rounded-full)",
              padding: "5px 14px",
            }}
          >
            {contentRating ? contentRating.toUpperCase() : "EDITOR'S PICK"}
          </span>
        </motion.div>

        <motion.p
          variants={itemVariants}
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 300,
            fontSize: "18px",
            color: "var(--mute-dark)",
            letterSpacing: "0.3px",
            marginBottom: "var(--spacing-xxs)",
          }}
        >
          {subtitle}
        </motion.p>

        <motion.h1
          variants={itemVariants}
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 300,
            fontSize: "clamp(38px, 5vw, 54px)",
            color: "var(--on-dark)",
            lineHeight: 1.1,
            letterSpacing: "-0.1px",
            marginBottom: "var(--spacing-md)",
          }}
        >
          {loading ? "Loading..." : title}
        </motion.h1>

        <motion.div variants={itemVariants} className="flex flex-wrap gap-2 mb-4">
          {tags.map((tag) => (
            <span
              key={tag.id}
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "12px",
                fontWeight: 500,
                color: "var(--on-dark)",
                border: "1px solid var(--hairline-dark)",
                borderRadius: "var(--rounded-full)",
                padding: "4px 12px",
              }}
            >
              {tag.attributes.name.en || Object.values(tag.attributes.name)[0]}
            </span>
          ))}
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="flex items-center flex-wrap gap-4 mb-5"
        >
          <div className="flex items-center gap-1.5">
            <BookOpen size={13} style={{ color: "var(--body-dark)" }} />
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "14px",
                color: "var(--body-dark)",
              }}
            >
              Ch. {lastChapter}
            </span>
          </div>
          <span style={{ color: "var(--hairline-dark)", fontSize: "1px" }}>
            &#x2502;
          </span>
          <div className="flex items-center gap-1.5">
            <Clock size={13} style={{ color: "#4ade80" }} />
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "14px",
                color: status ? "#4ade80" : "var(--body-dark)",
              }}
            >
              {status || "Unknown"}
            </span>
          </div>
        </motion.div>

        <motion.p
          variants={itemVariants}
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 400,
            fontSize: "15px",
            lineHeight: 1.65,
            color: "var(--body-dark)",
            marginBottom: "var(--spacing-xl)",
            maxWidth: "520px",
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {loading ? "Loading description..." : synopsis}
        </motion.p>

        <motion.div
          variants={itemVariants}
          className="flex items-center gap-3 flex-wrap"
        >
          <motion.button
            className="flex items-center gap-2"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "0.45px",
              color: "var(--on-dark)",
              backgroundColor: "var(--primary)",
              borderRadius: "var(--rounded-full)",
              padding: "12px 28px",
              height: "48px",
              border: "none",
              cursor: "pointer",
              transition: "background 0.22s",
              opacity: manga ? 1 : 0.6,
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => manga && navigate(`/manga/${manga.id}`)}
          >
            <Play size={16} fill="currentColor" stroke="none" />
            Read Now
          </motion.button>

          <motion.button
            className="flex items-center gap-2"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "0.45px",
              color: "var(--on-dark)",
              backgroundColor: "transparent",
              border: "1px solid var(--hairline-dark)",
              borderRadius: "var(--rounded-full)",
              padding: "12px 28px",
              height: "48px",
              cursor: "pointer",
              transition: "background 0.22s",
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Plus size={16} />
            Add to List
          </motion.button>
        </motion.div>

        <motion.p
          variants={itemVariants}
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "12px",
            color: "var(--mute-dark)",
            marginTop: "var(--spacing-md)",
            letterSpacing: "0.1px",
          }}
        >
          {author ? `By ${author}` : ""} {year ? `· ${year}` : ""}
        </motion.p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.9, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="absolute right-12 top-0 bottom-0 hidden lg:flex flex-col items-center justify-center gap-4"
        style={{ paddingBottom: "72px" }}
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{
            duration: 3.8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1.5,
          }}
        >
          <motion.div
            className="relative overflow-hidden"
            style={{
              width: "190px",
              height: "285px",
              borderRadius: "var(--rounded-md)",
              border: "1px solid var(--hairline-dark)",
              boxShadow:
                "0 40px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05)",
            }}
            whileHover={{
              scale: 1.04,
              transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
            }}
          >
            {cover && (
              <img
                src={cover}
                alt={title}
                className="w-full h-full object-cover"
              />
            )}
            <div
              className="absolute inset-x-0 bottom-0"
              style={{
                background:
                  "linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 100%)",
                padding: "12px",
                paddingTop: "32px",
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "var(--on-dark)",
                }}
              >
                {title}
              </p>
              <p
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "10px",
                  color: "var(--on-dark-mute)",
                  marginTop: "2px",
                }}
              >
                Ch. {lastChapter} · Just Updated
              </p>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          className="flex gap-1.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.5 }}
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "var(--rounded-full)",
                backgroundColor:
                  i === 0 ? "var(--on-dark)" : "rgba(255,255,255,0.3)",
              }}
            />
          ))}
        </motion.div>
      </motion.div>
    </section>
  );
}

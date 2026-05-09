import { useState, useRef, useEffect } from "react";
import {
  Search, Bell, Bookmark, ChevronLeft, ChevronRight,
  TrendingUp, Sparkles, Award, Flame,
} from "lucide-react";
import { motion, useInView, useMotionValue, animate } from "motion/react";
import { HeroSection } from "./HeroSection";
import { MangaCard } from "./MangaCard";
import { GENRE_TAG_IDS, getMangaByTag, MDManga } from "../services/mangadex";

/* ── Scroll-triggered section wrapper ───────────────────────── */

function AnimatedSection({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.08 });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 44 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 44 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ position: "relative" }}
    >
      {children}
    </motion.div>
  );
}

/* ── Genre list ──────────────────────────────────────────── */

const GENRES = [
  "All", "Action", "Fantasy", "Romance", "Horror",
  "Sci-Fi", "Slice of Life", "Sports", "Mystery", "Supernatural", "Isekai",
];

/* ── Top Navigation ──────────────────────────────────────── */

function TopNav() {
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <motion.nav
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 flex items-center justify-between"
      style={{
        height: "64px",
        padding: "0 var(--spacing-xxl)",
        backgroundColor: "rgba(0,0,0,0.88)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--hairline-dark)",
      }}
    >
      <div className="flex items-center gap-2.5">
        <motion.div
          className="flex items-center justify-center"
          style={{ width: "30px", height: "30px", borderRadius: "var(--rounded-sm)", backgroundColor: "var(--primary)" }}
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <span style={{ fontFamily: "var(--font-body)", fontSize: "16px", fontWeight: 700, color: "white", letterSpacing: "-0.5px" }}>M</span>
        </motion.div>
        <motion.span
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "20px", color: "var(--on-dark)", letterSpacing: "0.4px" }}
        >
          MangaHub
        </motion.span>
      </div>

      <div className="hidden md:flex items-center gap-7">
        {["Browse", "Trending", "New Releases", "Genres", "My List"].map((item, i) => (
          <motion.button
            key={item}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.35 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            style={{ fontFamily: "var(--font-body)", fontWeight: 500, fontSize: "15px", letterSpacing: "0.4px", color: i === 0 ? "var(--on-dark)" : "var(--body-dark)", background: "none", border: "none", cursor: "pointer", transition: "color 0.2s" }}
          >
            {item}
          </motion.button>
        ))}
      </div>

      <motion.div
        className="flex items-center gap-3"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className="flex items-center gap-2"
          style={{
            backgroundColor: "var(--surface-dark-elevated)",
            borderRadius: "var(--rounded-full)",
            padding: "8px 14px",
            border: searchFocused ? "1px solid var(--primary)" : "1px solid var(--hairline-dark)",
            transition: "border-color 0.2s, width 0.3s",
            width: searchFocused ? "200px" : "150px",
          }}
        >
          <Search size={13} style={{ color: "var(--mute-dark)", flexShrink: 0 }} />
          <input
            placeholder="Search manga..."
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            style={{ background: "none", border: "none", outline: "none", fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--on-dark)", width: "100%" }}
          />
        </div>
        {[<Bell key="bell" size={15} />, <Bookmark key="bk" size={15} />].map((icon, i) => (
          <motion.button
            key={i}
            className="flex items-center justify-center"
            style={{ width: "34px", height: "34px", borderRadius: "var(--rounded-full)", backgroundColor: "var(--surface-dark-elevated)", border: "1px solid var(--hairline-dark)", cursor: "pointer", color: "var(--body-dark)" }}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.18 }}
          >
            {icon}
          </motion.button>
        ))}
        <div className="flex items-center justify-center" style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "var(--primary)", flexShrink: 0 }}>
          <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 600, color: "white" }}>YU</span>
        </div>
      </motion.div>
    </motion.nav>
  );
}

/* ── Genre Filter ────────────────────────────────────────── */

function GenreFilter({ active, onSelect }: { active: string; onSelect: (g: string) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
      {GENRES.map((g, i) => (
        <motion.button
          key={g}
          onClick={() => onSelect(g)}
          initial={{ opacity: 0, scale: 0.82 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.32, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ scale: 1.06, transition: { duration: 0.18 } }}
          whileTap={{ scale: 0.94 }}
          style={{
            flexShrink: 0,
            fontFamily: "var(--font-body)",
            fontSize: "14px",
            fontWeight: 700,
            letterSpacing: "0.32px",
            padding: "8px 18px",
            borderRadius: "var(--rounded-full)",
            border: "1px solid",
            cursor: "pointer",
            transition: "background 0.2s, border-color 0.2s, color 0.2s",
            backgroundColor: active === g ? "var(--primary)" : "transparent",
            borderColor: active === g ? "var(--primary)" : "var(--hairline-dark)",
            color: active === g ? "var(--on-dark)" : "var(--body-dark)",
          }}
        >
          {g}
        </motion.button>
      ))}
    </div>
  );
}

/* ── Section header ──────────────────────────────────────── */

function SectionHeader({ icon, label, onLeft, onRight, showArrows = true }: {
  icon: React.ReactNode; label: string; onLeft?: () => void; onRight?: () => void; showArrows?: boolean;
}) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="flex items-center gap-2">
        {icon}
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "22px", color: "var(--on-dark)", letterSpacing: "0.1px" }}>
          {label}
        </h2>
      </div>
      {showArrows && (
        <div className="flex gap-2">
          {[{ fn: onLeft, Icon: ChevronLeft }, { fn: onRight, Icon: ChevronRight }].map(({ fn, Icon }, i) => (
            <motion.button
              key={i}
              onClick={fn}
              className="flex items-center justify-center"
              style={{ width: "36px", height: "36px", borderRadius: "var(--rounded-full)", backgroundColor: "rgba(255,255,255,0.08)", border: "1px solid var(--hairline-dark)", color: "var(--on-dark)", cursor: "pointer" }}
              whileHover={{ scale: 1.12, backgroundColor: "rgba(255,255,255,0.15)", transition: { duration: 0.18 } }}
              whileTap={{ scale: 0.9 }}
            >
              <Icon size={16} />
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Carousel section ────────────────────────────────────── */

function Carousel({ items, label, icon, badge }: { items: MDManga[]; label: string; icon: React.ReactNode; badge?: "hot" | "new" }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [dragLeft, setDragLeft] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (containerRef.current && trackRef.current) {
        const cw = containerRef.current.offsetWidth;
        const tw = trackRef.current.offsetWidth;
        setDragLeft(Math.min(0, -(tw - cw)));
      }
    };
    const t = setTimeout(measure, 60);
    window.addEventListener("resize", measure);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); };
  }, [items.length]);

  const scroll = (dir: "left" | "right") => {
    const delta = dir === "left" ? 450 : -450;
    const newX = Math.max(dragLeft, Math.min(0, x.get() + delta));
    animate(x, newX, { type: "spring", stiffness: 350, damping: 38 });
  };

  return (
    <div>
      <SectionHeader icon={icon} label={label} onLeft={() => scroll("left")} onRight={() => scroll("right")} />
      <div
        ref={containerRef}
        className="overflow-hidden"
        style={{ paddingBottom: "8px", paddingTop: "var(--spacing-sm)", position: "relative" }}
      >
        <motion.div
          ref={trackRef}
          drag="x"
          dragConstraints={{ left: dragLeft, right: 0 }}
          dragElastic={0.05}
          dragMomentum={true}
          style={{ x, display: "flex", gap: "var(--spacing-md)", width: "max-content", cursor: "grab", userSelect: "none" }}
          whileDrag={{ cursor: "grabbing" }}
        >
          {items.map((m, i) => <MangaCard key={m.id} manga={m} size="md" index={i} badge={badge} />)}
        </motion.div>
      </div>
    </div>
  );
}

/* ── Grid section ────────────────────────────────────────── */

function MangaGrid({ items, label, icon, badge }: { items: MDManga[]; label: string; icon: React.ReactNode; badge?: "hot" | "new" }) {
  return (
    <div>
      <SectionHeader icon={icon} label={label} showArrows={false} />
      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))" }}>
        {items.map((m, i) => <MangaCard key={m.id} manga={m} index={i} badge={badge} />)}
      </div>
    </div>
  );
}

/* ── Premium Banner ──────────────────────────────────────── */

function PremiumBanner() {
  return (
    <motion.div
      className="relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6"
      style={{ backgroundColor: "var(--surface-dark-elevated)", borderRadius: "var(--rounded-md)", padding: "var(--spacing-xxl)", border: "1px solid var(--hairline-dark)" }}
      whileHover={{ scale: 1.008, transition: { duration: 0.25 } }}
    >
      <div className="absolute top-0 left-0 right-0" style={{ height: "3px", background: `linear-gradient(to right, var(--ps-plus-gold-start), var(--ps-plus-gold-mid), var(--ps-plus-gold-end))`, animation: "shimmer 2.5s ease-in-out infinite" }} />
      <div>
        <div className="flex items-center gap-2 mb-2">
          <motion.div animate={{ rotate: [0, 15, -15, 0] }} transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}>
            <Sparkles size={16} style={{ color: "var(--ps-plus-gold-start)" }} />
          </motion.div>
          <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 700, letterSpacing: "0.4px", background: `linear-gradient(to right, var(--ps-plus-gold-start), var(--ps-plus-gold-end))`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            MANGA HUB PREMIUM
          </span>
        </div>
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "clamp(22px, 3vw, 28px)", color: "var(--on-dark)", letterSpacing: "0.1px", marginBottom: "var(--spacing-xs)" }}>
          Unlock the Full Collection
        </h3>
        <p style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--body-dark)", maxWidth: "460px", lineHeight: 1.6 }}>
          Access 50,000+ manga titles, early chapter releases, no ads, and exclusive creator content.
        </p>
      </div>
      <div className="flex flex-col items-center gap-2 flex-shrink-0">
        <motion.button
          style={{ fontFamily: "var(--font-body)", fontSize: "18px", fontWeight: 700, letterSpacing: "0.45px", color: "var(--on-dark)", backgroundColor: "var(--primary)", borderRadius: "var(--rounded-full)", padding: "12px 32px", height: "48px", border: "none", cursor: "pointer", whiteSpace: "nowrap" }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.2 }}
        >
          Get Premium
        </motion.button>
        <p style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--mute-dark)" }}>From $4.99/month · Cancel anytime</p>
      </div>
    </motion.div>
  );
}

/* ── Footer ──────────────────────────────────────────────── */

function Footer() {
  const cols = [
    { heading: "DISCOVER", links: ["Browse All", "Trending", "New Releases", "Top Rated", "Completed"] },
    { heading: "ACCOUNT", links: ["My Library", "Reading History", "Bookmarks", "Settings", "Notifications"] },
    { heading: "COMPANY", links: ["About Us", "Blog", "Careers", "Press Kit", "Support"] },
  ];
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.05 });

  return (
    <motion.footer
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      style={{ backgroundColor: "var(--primary)", padding: "var(--spacing-xxl)", marginTop: "var(--spacing-section)" }}
    >
      <div className="flex flex-col lg:flex-row justify-between gap-10" style={{ maxWidth: "1300px", margin: "0 auto" }}>
        <div style={{ maxWidth: "260px" }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-center justify-center" style={{ width: "28px", height: "28px", borderRadius: "var(--rounded-sm)", backgroundColor: "rgba(255,255,255,0.2)" }}>
              <span style={{ fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 700, color: "white" }}>M</span>
            </div>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "18px", color: "white", letterSpacing: "0.4px" }}>MangaHub</span>
          </div>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "rgba(255,255,255,0.72)", lineHeight: 1.65 }}>
            The world's largest manga reading platform. Discover, read, and share stories that move you.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-10">
          {cols.map((col) => (
            <div key={col.heading}>
              <h4 style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 700, letterSpacing: "0.4px", color: "rgba(255,255,255,0.9)", marginBottom: "12px" }}>{col.heading}</h4>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <motion.a href="#" style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "rgba(255,255,255,0.62)", textDecoration: "none", display: "inline-block" }} whileHover={{ x: 3, transition: { duration: 0.18 } }}>{l}</motion.a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.18)", marginTop: "var(--spacing-xl)", paddingTop: "var(--spacing-lg)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", maxWidth: "1300px", marginLeft: "auto", marginRight: "auto" }}>
        <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "rgba(255,255,255,0.5)" }}>© 2026 MangaHub. All rights reserved.</span>
        <div className="flex gap-6">
          {["Privacy Policy", "Terms of Service", "Cookie Settings"].map((t) => (
            <a key={t} href="#" style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "rgba(255,255,255,0.5)", textDecoration: "none" }}>{t}</a>
          ))}
        </div>
      </div>
    </motion.footer>
  );
}

/* ── Main MangaHub export ────────────────────────────────── */

export function MangaHub() {
  const [activeGenre, setActiveGenre] = useState("All");
  const [heroManga, setHeroManga] = useState<MDManga | null>(null);
  const [trending, setTrending] = useState<MDManga[]>([]);
  const [newReleases, setNewReleases] = useState<MDManga[]>([]);
  const [staffPicks, setStaffPicks] = useState<MDManga[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const trendingTag = GENRE_TAG_IDS.Action;
    const newTag = GENRE_TAG_IDS.Fantasy;
    const staffTag = GENRE_TAG_IDS.Mystery;

    Promise.all([
      getMangaByTag(trendingTag, 12),
      getMangaByTag(newTag, 12),
      getMangaByTag(staffTag, 12),
    ])
      .then(([trendRes, newRes, staffRes]) => {
        if (cancelled) return;
        const trendItems = trendRes.data || [];
        const newItems = newRes.data || [];
        const staffItems = staffRes.data || [];

        setTrending(trendItems);
        setNewReleases(newItems);
        setStaffPicks(staffItems);
        setHeroManga(trendItems[0] || newItems[0] || staffItems[0] || null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Failed to load manga. Please try again.");
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return (
    <div style={{ backgroundColor: "var(--canvas-dark)", minHeight: "100vh" }}>
      <TopNav />
      <HeroSection manga={heroManga} loading={loading} />
      <div style={{ padding: `var(--spacing-section) var(--spacing-xxl)`, display: "flex", flexDirection: "column", gap: "var(--spacing-section)" }}>
        {error && (
          <div style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--commerce)" }}>{error}</div>
        )}
        <AnimatedSection>
          <div>
            <div className="flex items-center gap-2 mb-5">
              <Flame size={18} style={{ color: "var(--commerce)" }} />
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "22px", color: "var(--on-dark)", letterSpacing: "0.1px" }}>Browse by Genre</h2>
            </div>
            <GenreFilter active={activeGenre} onSelect={setActiveGenre} />
          </div>
        </AnimatedSection>
        <AnimatedSection delay={0.05}>
          <Carousel items={trending} label="Trending Now" icon={<TrendingUp size={20} style={{ color: "var(--primary)" }} />} badge="hot" />
        </AnimatedSection>
        <AnimatedSection delay={0.05}><PremiumBanner /></AnimatedSection>
        <AnimatedSection delay={0.05}>
          <MangaGrid items={newReleases} label="New Releases" icon={<Sparkles size={20} style={{ color: "var(--ps-plus-gold-start)" }} />} badge="new" />
        </AnimatedSection>
        <AnimatedSection delay={0.05}>
          <Carousel items={staffPicks} label="Staff Picks" icon={<Award size={20} style={{ color: "var(--commerce)" }} />} />
        </AnimatedSection>
      </div>
      <Footer />
    </div>
  );
}
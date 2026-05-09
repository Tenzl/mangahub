import { useState } from "react";
import { Home, Film, BookOpen, Bookmark, Settings } from "lucide-react";
import { motion } from "motion/react";
import { useNavigate } from "react-router";

export function SidebarNav() {
  const [active, setActive] = useState(0);
  const navigate = useNavigate();

  const topItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Film, label: "Videos", path: "/" },
    { icon: BookOpen, label: "Library", path: "/" },
    { icon: Bookmark, label: "Bookmarks", path: "/" },
  ];

  return (
    <nav
      className="flex flex-col items-center justify-between flex-shrink-0"
      style={{
        width: "60px",
        height: "100vh",
        backgroundColor: "var(--surface-dark-elevated)",
        borderRight: "1px solid var(--hairline-dark)",
        padding: "var(--spacing-md) 0",
      }}
    >
      <div className="flex flex-col items-center gap-6">
        <motion.div
          className="flex items-center justify-center mb-2 cursor-pointer"
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "var(--rounded-sm)",
            backgroundColor: "var(--primary)",
          }}
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ scale: 1.1 }}
          onClick={() => navigate("/")}
        >
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "16px",
              fontWeight: 700,
              color: "white",
              letterSpacing: "-0.5px",
            }}
          >
            M
          </span>
        </motion.div>

        {topItems.map(({ icon: Icon, label, path }, i) => (
          <motion.button
            key={i}
            title={label}
            onClick={() => { setActive(i); navigate(path); }}
            className="flex items-center justify-center"
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "var(--rounded-md)",
              backgroundColor: active === i ? "rgba(0,112,209,0.18)" : "transparent",
              border: "none",
              cursor: "pointer",
              color: active === i ? "var(--primary)" : "var(--on-dark-mute)",
              transition: "background 0.2s, color 0.2s",
            }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.42, delay: 0.2 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ scale: 1.15, transition: { duration: 0.18 } }}
            whileTap={{ scale: 0.9 }}
          >
            <Icon size={20} strokeWidth={1.5} />
          </motion.button>
        ))}
      </div>

      <div className="flex flex-col items-center gap-4">
        <motion.button
          title="Settings"
          className="flex items-center justify-center"
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "var(--rounded-md)",
            backgroundColor: "transparent",
            border: "none",
            cursor: "pointer",
            color: "var(--on-dark-mute)",
          }}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.42, delay: 0.56, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ scale: 1.15, rotate: 45, transition: { duration: 0.25 } }}
          whileTap={{ scale: 0.9 }}
        >
          <Settings size={20} strokeWidth={1.5} />
        </motion.button>

        <motion.div
          className="flex items-center justify-center"
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            backgroundColor: "var(--primary)",
          }}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.62, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ scale: 1.1 }}
        >
          <span style={{ fontFamily: "var(--font-body)", fontSize: "11px", fontWeight: 600, color: "white" }}>
            YU
          </span>
        </motion.div>
      </div>
    </nav>
  );
}

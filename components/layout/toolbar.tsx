"use client";
import { useEffect, useState } from "react";
import { Moon, Sun, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function Toolbar() {
  const [theme, setTheme] = useState<"light" | "dark" | "eyecare">("light");

  useEffect(() => {
    const saved = localStorage.getItem("theme") as "light" | "dark" | "eyecare" | null;
    if (saved) {
      setTheme(saved);
      document.documentElement.classList.remove("dark", "eyecare");
      if (saved !== "light") {
        document.documentElement.classList.add(saved);
      }
    }
  }, []);

  function handleThemeChange(e: React.MouseEvent<HTMLButtonElement>, nextTheme: "light" | "dark" | "eyecare") {
    if (theme === nextTheme) {
      // Toggle off eyecare if we click it again
      if (nextTheme === "eyecare") {
        nextTheme = localStorage.getItem("last_main_theme") === "dark" ? "dark" : "light";
      } else {
        return;
      }
    }

    if (nextTheme !== "eyecare" && theme !== "eyecare") {
      localStorage.setItem("last_main_theme", nextTheme);
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const applyTheme = () => {
      document.documentElement.classList.remove("dark", "eyecare");
      if (nextTheme !== "light") {
        document.documentElement.classList.add(nextTheme);
      }
      localStorage.setItem("theme", nextTheme);
      setTheme(nextTheme);
    };

    if (!document.startViewTransition) {
      applyTheme();
      return;
    }

    const transition = document.startViewTransition(applyTheme);
    transition.ready.then(() => {
      // Very basic clip path transition for all
      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`,
      ];

      document.documentElement.animate(
        {
          clipPath,
        },
        {
          duration: 500,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  }

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-2 p-2 rounded-full bg-background/80 backdrop-blur-lg border shadow-lg shadow-black/5 ring-1 ring-black/5 dark:ring-white/10 dark:shadow-black/20">

        {/* Dark / Light Toggle */}
        <button
          onClick={(e) => handleThemeChange(e, theme === "dark" ? "light" : "dark")}
          className="p-3 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors relative group"
          aria-label="Toggle dark mode"
        >
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          <span className="absolute -top-10 left-1/2 -translate-x-1/2 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all bg-popover text-popover-foreground text-xs px-2 py-1 rounded-md whitespace-nowrap shadow-sm border pointer-events-none">
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </span>
        </button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Eye Care Toggle */}
        <button
          onClick={(e) => handleThemeChange(e, "eyecare")}
          className={cn(
            "p-3 rounded-full transition-colors relative group",
            theme === "eyecare"
              ? "bg-[#d4a373]/20 text-[#bc6c25] hover:bg-[#d4a373]/30"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          )}
          aria-label="Toggle eye care mode"
        >
          {theme === "eyecare" ? <Eye size={20} /> : <EyeOff size={20} />}
          <span className="absolute -top-10 left-1/2 -translate-x-1/2 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all bg-popover text-popover-foreground text-xs px-2 py-1 rounded-md whitespace-nowrap shadow-sm border pointer-events-none">
            Eye Care Mode
          </span>
        </button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* GitHub Link */}
        <a
          href="https://github.com/bhavanshgoyal/document-summarizer"
          target="_blank"
          rel="noopener noreferrer"
          className="p-3 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors relative group"
          aria-label="GitHub Repository"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
            <path d="M9 18c-4.51 2-5-2-7-2" />
          </svg>
          <span className="absolute -top-10 left-1/2 -translate-x-1/2 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all bg-popover text-popover-foreground text-xs px-2 py-1 rounded-md whitespace-nowrap shadow-sm border pointer-events-none">
            View Source
          </span>
        </a>

      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const dark = saved === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  function toggleTheme(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !isDark;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const applyTheme = () => {
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("theme", next ? "dark" : "light");
      setIsDark(next);
    };

    // Feature check — browsers without View Transitions just get an instant swap.
    if (!document.startViewTransition) {
      applyTheme();
      return;
    }

    const transition = document.startViewTransition(applyTheme);
    transition.ready.then(() => {
      const isDarkToLight = !next;
      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`,
      ];

      document.documentElement.animate(
        {
          clipPath: isDarkToLight ? [...clipPath].reverse() : clipPath,
          ...(isDarkToLight && { zIndex: [1, 1] }),
        },
        {
          duration: 500,
          easing: "ease-in-out",
          pseudoElement: isDarkToLight
            ? "::view-transition-old(root)"
            : "::view-transition-new(root)",
        }
      );
    });
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      className="fixed bottom-6 right-6 z-50 rounded-full size-14 flex items-center justify-center bg-primary text-primary-foreground shadow-lg hover:opacity-90 transition-opacity text-2xl"
    >
      {isDark ? "☀️" : "🌙"}
    </button>
  );
}

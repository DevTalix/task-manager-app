"use client";

import { useTheme } from "@/app/providers";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
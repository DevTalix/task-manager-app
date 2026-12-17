import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="text-center space-y-3">
        <span className="inline-block rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-medium px-3 py-1">
          Taskly
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Organise your day, effortlessly
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          A modern task manager with secure authentication, priorities,
          deadlines and real-time updates — all in one place.
        </p>
      </div>

      <div className="flex gap-3">
        <Link
          href="/register"
          className="rounded-lg bg-indigo-600 text-white px-5 py-2.5 font-medium hover:bg-indigo-700 transition"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 font-medium hover:bg-white dark:hover:bg-slate-800 transition"
        >
          Login
        </Link>
      </div>
    </main>
  );
}
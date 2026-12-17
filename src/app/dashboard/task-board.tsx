"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Comment = { id: string; text: string; createdAt: Date | string };
type Task = {
  id: string;
  title: string;
  description: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  dueDate: Date | string | null;
  recurring: string | null;
  timeSpent: number;
  timerStart: Date | string | null;
  comments: Comment[];
};

const statusLabel: Record<Task["status"], string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

const priorityStyle: Record<Task["priority"], string> = {
  LOW: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  MEDIUM: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  HIGH: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
};

function fmtDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function TaskBoard({ initialTasks }: { initialTasks: Task[] }) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>(initialTasks ?? []);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [recurring, setRecurring] = useState("");
  const [busy, setBusy] = useState(false);

  const [filterStatus, setFilterStatus] = useState<"ALL" | Task["status"]>("ALL");
  const [filterPriority, setFilterPriority] = useState<"ALL" | Task["priority"]>("ALL");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        description: description.trim() || null,
        priority,
        dueDate: dueDate || null,
        recurring: recurring || null,
      }),
    });

    setBusy(false);
    if (!res.ok) return;

    const task = await res.json();
    setTasks([task, ...tasks]);
    setTitle("");
    setDescription("");
    setPriority("MEDIUM");
    setDueDate("");
    setRecurring("");
    router.refresh();
  }

  async function updateTask(id: string, patch: Partial<Task>) {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    if (patch.status === "COMPLETED") router.refresh();
  }

  async function deleteTask(id: string) {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  async function addComment(taskId: string, text: string) {
    if (!text.trim()) return;
    const res = await fetch(`/api/tasks/${taskId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return;
    const comment = await res.json();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, comments: [...(t.comments ?? []), comment] } : t
      )
    );
  }

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filterStatus !== "ALL" && t.status !== filterStatus) return false;
      if (filterPriority !== "ALL" && t.priority !== filterPriority) return false;
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [tasks, filterStatus, filterPriority, search]);

  // Group by day for simple calendar view
  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const key = new Date(t.dueDate).toISOString().slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [tasks]);

  return (
    <div className="space-y-4">
      {/* Composer */}
      <form
        onSubmit={createTask}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-3 space-y-2"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs to be done?"
            className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Task["priority"])}
            className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <select
            value={recurring}
            onChange={(e) => setRecurring(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="">Once</option>
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="sm:col-span-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {busy ? "..." : "Add"}
          </button>
        </div>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional notes / plan (description)"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
        />
      </form>

      {/* Filters + View toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks..."
          className="flex-1 min-w-[140px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
        >
          <option value="ALL">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </select>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as any)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
        >
          <option value="ALL">All priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
        <button
          onClick={() => setView(view === "list" ? "calendar" : "list")}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
        >
          {view === "list" ? "📅 Calendar" : "📋 List"}
        </button>
      </div>

      {view === "list" ? (
        <ul className="space-y-3">
          {filtered.map((task) => {
            const overdue =
              task.dueDate &&
              task.status !== "COMPLETED" &&
              new Date(task.dueDate).getTime() < Date.now();
            const running = !!task.timerStart;
            return (
              <li
                key={task.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-3 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p
                      className={`break-words ${
                        task.status === "COMPLETED"
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "font-semibold text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                        {task.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className={`rounded-md px-2 py-0.5 font-medium ${priorityStyle[task.priority]}`}>
                        {task.priority}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {task.dueDate
                          ? `Due ${new Date(task.dueDate).toLocaleDateString()}`
                          : "No due date"}
                      </span>
                      {overdue && (
                        <span className="rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 px-2 py-0.5 font-medium">
                          Overdue
                        </span>
                      )}
                      {task.recurring && (
                        <span className="rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 px-2 py-0.5 font-medium">
                          {task.recurring}
                        </span>
                      )}
                      <span className="text-slate-400 dark:text-slate-500">
                        ⏱ {fmtDuration(task.timeSpent)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="text-xs text-rose-600 dark:text-rose-400 shrink-0"
                  >
                    Delete
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(["PENDING", "IN_PROGRESS", "COMPLETED"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => updateTask(task.id, { status: s })}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                        task.status === s
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {statusLabel[s]}
                    </button>
                  ))}
                  <button
                    onClick={() =>
                      updateTask(task.id, { action: running ? "stopTimer" : "startTimer" } as any)
                    }
                    className={`rounded-full px-3 py-1 text-xs font-medium border ${
                      running
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {running ? "Stop" : "Start"} timer
                  </button>
                </div>

                <TaskComments task={task} onAdd={(text) => addComment(task.id, text)} />
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
              No tasks match your filters.
            </li>
          )}
        </ul>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
          <h3 className="text-sm font-semibold">Upcoming (grouped by due date)</h3>
          {byDay.length === 0 && (
            <p className="text-xs text-slate-500">No tasks with due dates yet.</p>
          )}
          {byDay.map(([day, items]) => (
            <div key={day} className="border-t border-slate-200 dark:border-slate-800 pt-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {new Date(day).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <ul className="mt-1 space-y-1">
                {items.map((t) => (
                  <li key={t.id} className="flex items-center justify-between text-xs">
                    <span className={t.status === "COMPLETED" ? "line-through text-slate-400" : ""}>
                      {t.title}
                    </span>
                    <span className={`rounded-md px-1.5 py-0.5 ${priorityStyle[t.priority]}`}>
                      {t.priority}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskComments({ task, onAdd }: { task: Task; onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const comments = task.comments ?? [];

  return (
    <div className="text-xs">
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-indigo-600 dark:text-indigo-400 font-medium"
      >
        💬 {comments.length} note{comments.length === 1 ? "" : "s"}
      </button>
      {open && (
        <div className="mt-2 space-y-1">
          {comments.map((c) => (
            <p key={c.id} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1">
              {c.text}
            </p>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAdd(text);
              setText("");
            }}
            className="flex gap-1"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add a note..."
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
            />
            <button className="rounded-md bg-indigo-600 text-white px-2 py-1 text-xs">
              Add
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
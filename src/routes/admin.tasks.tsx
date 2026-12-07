import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminBrief, Field, inputClass, Pill } from "@/components/admin/bits";
import { useAdmin, type AdminTask } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/tasks")({
  component: TasksAdmin,
});

function TasksAdmin() {
  const tasks = useAdmin((s) => s.tasks);
  const saveTask = useAdmin((s) => s.saveTask);
  const createTask = useAdmin((s) => s.createTask);
  const toggleTask = useAdmin((s) => s.toggleTask);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [tab, setTab] = useState<"tasks" | "templates" | "rules">("tasks");
  const [editingId, setEditingId] = useState<string | null>(tasks[0]?.id ?? null);
  const [draft, setDraft] = useState<AdminTask | null>(tasks[0] ?? null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(
    () =>
      tasks.filter((task) => {
        if (query && !task.name.toLowerCase().includes(query.toLowerCase())) return false;
        if (type !== "all" && task.rewardType !== type) return false;
        if (status !== "all" && task.status !== status) return false;
        return true;
      }),
    [tasks, query, type, status],
  );
  const slice = filtered.slice(page * 6, page * 6 + 6);
  const active = tasks.filter((task) => task.status === "active").length;

  function open(task: AdminTask) {
    setEditingId(task.id);
    setDraft({ ...task });
  }

  return (
    <div>
      <p className="text-xs text-slate sm:text-sm">Tasks & Bonuses / Tasks</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Tasks</h1>
      <p className="mt-1 text-sm text-slate">Manage task definitions in this preview. Rewards are play money.</p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {(["tasks", "templates", "rules"] as const).map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={cn("h-11 shrink-0 whitespace-nowrap rounded-xl px-4 text-sm font-semibold capitalize", tab === item ? "bg-brand text-surface" : "border border-line bg-surface")}>{item === "rules" ? "Bonus rules" : item === "templates" ? "Task templates" : "Tasks"}</button>
        ))}
      </div>
      {tab === "rules" ? (
        <article className="mt-4 rounded-3xl border border-line bg-surface p-4 text-sm text-slate sm:p-5">
          Bonuses credited from these tasks stay inside the simulation. There is no cash prize, no deposit address, and no fee to unlock a reward.
        </article>
      ) : null}
      {tab !== "rules" ? (
        <>
          <AdminBrief example="If a task is set to $25 fixed reward, completing that task adds a simulated $25 bonus to the member's task outcome. A paused task cannot be newly completed while inactive.">Each task defines what the member is asked to do, what reward it represents, and whether it is currently available.</AdminBrief>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
            <Mini label="Total tasks" value={String(tasks.length)} />
            <Mini label="Active tasks" value={String(active)} />
            <Mini label="Inactive tasks" value={String(tasks.length - active)} />
            <Mini label="Templates" value={String(tasks.length)} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 lg:flex">
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search tasks by name" className={cn(inputClass, "col-span-2")} />
            <select value={type} onChange={(event) => setType(event.target.value)} className={inputClass}><option value="all">All types</option><option value="fixed">Fixed amount</option><option value="percentage">Percentage</option></select>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
            <button type="button" onClick={() => { const id = createTask(); const created = useAdmin.getState().tasks.find((task) => task.id === id); if (created) open(created); toast.success("Task created"); }} className="col-span-2 h-11 shrink-0 whitespace-nowrap rounded-xl bg-brand px-4 text-sm font-semibold text-surface lg:col-span-1">Create task</button>
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
            <div className="min-w-0 space-y-2">
              {slice.map((task) => (
                <button key={task.id} type="button" onClick={() => open(task)} className={cn("flex w-full flex-col gap-2 rounded-2xl border bg-surface p-3.5 text-left sm:grid sm:grid-cols-[1.4fr_0.7fr_0.6fr_0.7fr_auto] sm:items-center sm:p-4", editingId === task.id ? "border-brand" : "border-line")}>
                  <span><span className="block font-semibold">{task.name}</span><span className="block text-xs text-slate">{task.description}</span></span>
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:contents">
                    <span className="text-xs text-slate sm:text-sm sm:text-ink">{task.rewardType === "fixed" ? "Fixed" : "Percent"}</span>
                    <span className="font-semibold tabular-nums">{task.rewardType === "fixed" ? `$${task.value.toFixed(2)}` : `${task.value}%`}</span>
                    <Pill tone={task.status === "active" ? "green" : "amber"}>{task.status === "active" ? "Active" : "Inactive"}</Pill>
                    <span className="hidden text-xs text-slate sm:inline">{new Date(task.updatedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                  </div>
                </button>
              ))}
              <div className="flex justify-end gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="size-11 rounded-full border border-line disabled:opacity-40">‹</button>
                <button type="button" disabled={(page + 1) * 6 >= filtered.length} onClick={() => setPage(page + 1)} className="size-11 rounded-full border border-line disabled:opacity-40">›</button>
              </div>
            </div>
            {draft ? (
              <form
                className="order-first rounded-3xl border border-line bg-surface p-4 xl:order-last"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveTask(draft);
                  toast.success("Task saved");
                }}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Edit task</h2>
                  <button type="button" onClick={() => setDraft(null)} className="flex size-10 items-center justify-center rounded-xl text-lg text-slate hover:bg-brand-mist" aria-label="Close">×</button>
                </div>
                <div className="mt-3 space-y-3">
                  <Field label="Task name"><input className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
                  <Field label="Description"><textarea className="min-h-20 w-full rounded-xl border border-line p-3 text-base outline-none sm:text-sm" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
                  <label className="block text-sm">
                    Amount type
                    <select className={inputClass + " mt-1"} value={draft.amountType || (draft.rewardType === "percentage" ? "percentage" : "fixed")} onChange={(e) => setDraft({ ...draft, amountType: e.target.value as any, rewardType: e.target.value as any })}>
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed amount</option>
                    </select>
                  </label>
                  {(draft.amountType || draft.rewardType) === "percentage" ? (
                    <>
                      <div>
                        <p className="text-sm">Percent</p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {[10, 20, 30, 50].map((n) => (
                            <button key={n} type="button" onClick={() => setDraft({ ...draft, percent: n, value: n })} className={"h-9 rounded-full border px-3 text-sm font-semibold " + (draft.percent === n ? "border-brand bg-brand text-surface" : "border-line")}>{n}%</button>
                          ))}
                        </div>
                        <input className={inputClass + " mt-2"} inputMode="numeric" placeholder="Custom percent" value={draft.percent ?? draft.value ?? 0} onChange={(e) => setDraft({ ...draft, percent: Math.max(0, Number(e.target.value) || 0), value: Math.max(0, Number(e.target.value) || 0) })} />
                      </div>
                      <label className="block text-sm">
                        Percentage of
                        <select className={inputClass + " mt-1"} value={draft.percentBasis || "withdrawal_amount"} onChange={(e) => setDraft({ ...draft, percentBasis: e.target.value as any })}>
                          <option value="withdrawal_amount">% of withdrawal amount</option>
                          <option value="total_deposit">% of total deposit</option>
                          <option value="current_balance">% of withdrawable balance</option>
                          <option value="total_trading">% of total trading amount</option>
                        </select>
                      </label>
                    </>
                  ) : (
                    <Field label="Fixed amount (USD)">
                      <input className={inputClass} inputMode="decimal" value={((draft.fixedCents ?? Math.round((draft.value || 0) * 100)) / 100).toFixed(2)} onChange={(e) => setDraft({ ...draft, fixedCents: Math.round(Number(e.target.value || 0) * 100), value: Number(e.target.value) || 0 })} />
                    </Field>
                  )}
                  <label className="block text-sm">
                    Reward type
                    <select className={inputClass + " mt-1"} value={draft.rewardMode || "multiplier"} onChange={(e) => setDraft({ ...draft, rewardMode: e.target.value as any })}>
                      <option value="multiplier">Multiplier (e.g. 4×)</option>
                      <option value="fixed">Fixed reward amount</option>
                    </select>
                  </label>
                  {(draft.rewardMode || "multiplier") === "fixed" ? (
                    <Field label="Fixed reward (USD)">
                      <input className={inputClass} inputMode="decimal" value={((draft.rewardFixedCents || 0) / 100).toFixed(2)} onChange={(e) => setDraft({ ...draft, rewardFixedCents: Math.round(Number(e.target.value || 0) * 100) })} />
                    </Field>
                  ) : (
                    <>
                      <div>
                        <p className="text-sm">Reward multiplier (default 4×)</p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {[2, 3, 4, 5, 6].map((n) => (
                            <button key={n} type="button" onClick={() => setDraft({ ...draft, rewardMultiplier: n })} className={"h-9 rounded-full border px-3 text-sm font-semibold " + (draft.rewardMultiplier === n ? "border-brand bg-brand text-surface" : "border-line")}>{n}×</button>
                          ))}
                        </div>
                        <input className={inputClass + " mt-2"} inputMode="numeric" value={draft.rewardMultiplier ?? 4} onChange={(e) => setDraft({ ...draft, rewardMultiplier: Math.max(1, Number(e.target.value) || 4) })} />
                      </div>
                      <label className="block text-sm">
                        Multiplier based on
                        <select className={inputClass + " mt-1"} value={draft.rewardBasis || "withdrawal_amount"} onChange={(e) => setDraft({ ...draft, rewardBasis: e.target.value as any })}>
                          <option value="withdrawal_amount">Amount they are about to withdraw</option>
                          <option value="total_deposit">Total deposit</option>
                          <option value="current_balance">Current withdrawable balance</option>
                          <option value="total_trading">Total trading amount</option>
                        </select>
                      </label>
                    </>
                  )}
                  <Field label="Status">
                    <select className={inputClass} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminTask["status"] })}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </Field>
                  <div className="flex gap-2">
                    <button type="button" className="h-11 flex-1 whitespace-nowrap rounded-xl border border-line text-sm font-semibold" onClick={() => { toggleTask(draft.id); toast.message("Status toggled"); }}>Toggle status</button>
                    <button type="submit" className="h-11 flex-1 whitespace-nowrap rounded-xl bg-brand text-sm font-semibold text-surface">Save changes</button>
                  </div>
                </div>
              </form>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return <article className="rounded-2xl border border-line bg-surface p-3.5 sm:rounded-3xl sm:p-4"><p className="text-xs text-slate sm:text-sm">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</p></article>;
}

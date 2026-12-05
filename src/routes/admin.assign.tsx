import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminBrief, money } from "@/components/admin/bits";
import { useAdmin, userById, type Assignment } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/assign")({
  component: AssignPage,
});

type Draft = Assignment & { key: string };

function AssignPage() {
  const users = useAdmin((s) => s.users);
  const tasks = useAdmin((s) => s.tasks);
  const selectedUserId = useAdmin((s) => s.selectedUserId);
  const setSelectedUser = useAdmin((s) => s.setSelectedUser);
  const assign = useAdmin((s) => s.assign);
  const user = userById(users, selectedUserId);
  const [rows, setRows] = useState<Draft[]>(() => firstRows(tasks));
  const [userIndex, setUserIndex] = useState(0);

  function changeUser() {
    if (users.length === 0) return;
    const next = users[(userIndex + 1) % users.length];
    setUserIndex(userIndex + 1);
    if (next) setSelectedUser(next.id);
  }

  function addRow() {
    if (rows.length >= 3) return;
    const task = tasks[rows.length] ?? tasks[0];
    if (!task) return;
    setRows([...rows, { key: `${task.id}-${rows.length}`, taskId: task.id, rewardType: task.rewardType, value: task.value }]);
  }

  const filled = rows.filter((row) => row.taskId);

  return (
    <div>
      <p className="text-xs text-slate sm:text-sm">Tasks & Bonuses / Assign Task</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Assign Task</h1>
      <p className="mt-1 text-sm text-slate">Attach up to 3 bonus tasks to a registered member account.</p>
      <AdminBrief example="For a $200 withdrawal, a 20% task means a $40 task amount. If the reward multiplier is 4×, the simulated reward basis would be $160 under that rule.">Assigning a task changes what the selected member sees in their task flow. The preview explains the amount and reward before you assign it.</AdminBrief>
      <article className="mt-4 flex flex-col gap-3 rounded-3xl border border-line bg-surface p-4 sm:mt-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{user ? user.name : "No registered users yet"}</p>
          <p className="text-sm text-slate">{user ? `${user.id} · ${user.status} · ${user.vip}` : "Create an account first to assign tasks."}</p>
        </div>
        <p className="text-sm">Trading balance <span className="font-semibold tabular-nums">{money(user?.tradingCents ?? 0)}</span></p>
        <button type="button" disabled={users.length === 0} onClick={changeUser} className="h-11 whitespace-nowrap rounded-xl border border-brand px-3.5 text-sm font-semibold text-brand disabled:opacity-40">Change user</button>
      </article>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_18rem]">
        <section className="rounded-3xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Assign tasks</h2>
            <span className="text-xs text-slate tabular-nums">{filled.length}/3 tasks added</span>
          </div>
          <div className="mt-3 space-y-3">
            {rows.map((row, index) => (
              <div key={row.key} className="grid gap-2 rounded-2xl border border-line p-3 md:grid-cols-[1.3fr_1fr_8rem_auto]">
                <select className="h-11 rounded-xl border border-line px-3 text-base sm:text-sm" value={row.taskId} onChange={(event) => setRows(rows.map((item) => item.key === row.key ? { ...item, taskId: event.target.value } : item))}>
                  {tasks.map((task) => <option key={task.id} value={task.id}>{task.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  {(["fixed", "percentage"] as const).map((kind) => (
                    <button key={kind} type="button" onClick={() => setRows(rows.map((item) => item.key === row.key ? { ...item, rewardType: kind } : item))} className={cn("h-11 rounded-xl border text-sm", row.rewardType === kind ? "border-brand text-brand" : "border-line")}>{kind === "fixed" ? "Fixed" : "Percent"}</button>
                  ))}
                </div>
                <input className="h-11 rounded-xl border border-line px-3 text-base sm:text-sm" inputMode="decimal" value={String(row.value)} onChange={(event) => setRows(rows.map((item) => item.key === row.key ? { ...item, value: Number(event.target.value) || 0 } : item))} />
                <button type="button" className="h-11 whitespace-nowrap rounded-xl border border-line px-3 text-sm" onClick={() => setRows(rows.filter((item) => item.key !== row.key))}>Remove {index + 1}</button>
              </div>
            ))}
            {rows.length < 3 ? <button type="button" onClick={addRow} className="h-12 w-full rounded-2xl border border-dashed border-line text-sm font-semibold text-brand">Add another task</button> : null}
          </div>
        </section>
        <aside className="rounded-3xl border border-line bg-surface p-4">
          <h2 className="font-semibold">Assignment preview</h2>
          <ol className="mt-3 space-y-2 text-sm tabular-nums">
            {filled.map((row, index) => {
              const task = tasks.find((item) => item.id === row.taskId);
              return <li key={row.key}>{index + 1}. {task?.name} · {row.rewardType === "fixed" ? `$${row.value.toFixed(2)}` : `${row.value}%`}</li>;
            })}
          </ol>
          <p className="mt-3 text-sm text-slate">{filled.length} tasks will show on {user?.name}'s task list in this preview.</p>
        </aside>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="h-12 rounded-xl border border-line px-5 font-semibold" onClick={() => setRows([])}>Cancel</button>
        <button
          type="button"
          className="h-12 rounded-xl bg-brand px-5 font-semibold text-surface disabled:opacity-40"
          disabled={!user || filled.length === 0}
          onClick={() => {
            if (!user) return;
            assign(user.id, filled.map(({ taskId, rewardType, value }) => ({ taskId, rewardType, value })));
            toast.success(`${filled.length} tasks assigned to ${user.name}`);
          }}
        >
          Assign task
        </button>
      </div>
    </div>
  );
}

function firstRows(tasks: { id: string; rewardType: "fixed" | "percentage"; value: number }[]): Draft[] {
  return tasks.slice(0, 2).map((task) => ({ key: task.id, taskId: task.id, rewardType: task.rewardType, value: task.value }));
}

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminBrief, inputClass, money, Pill, Stat, when } from "@/components/admin/bits";
import { useAdmin, userById, type CustomWithdrawalTask, type WithdrawalRow } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/withdrawals")({
  component: WithdrawalsAdmin,
});

function WithdrawalsAdmin() {
  const rows = useAdmin((s) => s.withdrawals);
  const users = useAdmin((s) => s.users);
  const setStatus = useAdmin((s) => s.setWithdrawalStatus);
  const [query, setQuery] = useState("");
  const [status, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(rows[0]?.id ?? "");
  const setWithdrawalTasks = useAdmin((s) => s.setWithdrawalTasks);
  const setWithdrawalReceipt = useAdmin((s) => s.setWithdrawalReceipt);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<CustomWithdrawalTask, "id" | "status" | "createdAt">>({
    name: "Extra Task",
    amountType: "percentage",
    fixedCents: 5000,
    percent: 20,
    percentBasis: "withdrawal_amount",
    rewardType: "multiplier",
    rewardMultiplier: 4,
    rewardBasis: "withdrawal_amount",
    rewardFixedCents: 0,
  });
  const visible = rows.filter((row) => {
    const user = userById(users, row.userId);
    const hay = `${row.id} ${user?.name}`.toLowerCase();
    if (query && !hay.includes(query.toLowerCase())) return false;
    if (status !== "all" && row.status !== status) return false;
    return true;
  });
  const current = rows.find((row) => row.id === selected) ?? visible[0];
  const person = current ? userById(users, current.userId) : undefined;
  const waiting = rows.filter((row) => row.status === "Pending review" || row.status === "Recorded");

  function act(next: WithdrawalRow["status"]) {
    if (!current) return;
    setStatus(current.id, next);
    toast.success(`${current.id} marked ${next}`);
  }

  return (
    <div>
      <p className="text-xs text-slate sm:text-sm">Transactions / Withdrawals</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Withdrawals</h1>
      <p className="mt-1 text-sm text-slate">Review member withdrawal requests recorded in the database. Fee is $0.00.</p>
      <AdminBrief example={current ? `A ${current.amountCents / 100} withdrawal marked Pending review stays available for admin review until it is approved, rejected, or recorded.` : "Select a withdrawal to see its review state and controls."}>This page is the review queue. Admin actions change the withdrawal status and, for pending withdrawals, can also change or remove unfinished custom tasks.</AdminBrief>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
        <Stat label="Waiting" value={String(waiting.length)} note={money(waiting.reduce((sum, row) => sum + row.amountCents, 0))} />
        <Stat label="Fee" value="$0.00" note="No fee" />
        <Stat label="Completed" value={String(rows.filter((row) => row.status === "Completed").length)} />
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by user or reference" />
        <select className={inputClass} value={status} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option>Pending review</option>
          <option>Recorded</option>
          <option>Completed</option>
          <option>Rejected</option>
        </select>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-2">
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">No withdrawals recorded yet.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("flex w-full flex-col gap-2 rounded-2xl border bg-surface p-3.5 text-left sm:grid sm:grid-cols-5 sm:items-center sm:p-4", current?.id === row.id ? "border-brand" : "border-line")}>
                <div className="flex items-start justify-between gap-2 sm:contents">
                  <span className="min-w-0 font-semibold">{row.id}<span className="block truncate text-xs font-normal text-slate">{user?.name ?? row.userEmail}</span></span>
                  <span className="font-semibold tabular-nums sm:font-normal">{money(row.amountCents)}</span>
                </div>
                <span className="hidden text-sm tabular-nums sm:inline">Fee $0.00</span>
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <Pill tone={row.status === "Completed" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                  <span className="text-xs text-slate">{when(row.submittedAt)}</span>
                </div>
              </button>
            );
          })}
        </div>
        {current && person ? (
          <aside className="order-first rounded-3xl border border-line bg-surface p-4 xl:order-last">
            <h2 className="font-semibold">Withdrawal detail</h2>
            <p className="text-sm text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person.name}</p>
            <p className="text-sm text-slate">{person.id} · {person.vip}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Amount</dt><dd className="font-semibold tabular-nums">{money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Fee</dt><dd className="tabular-nums">$0.00</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd>{current.status}</dd></div>
              <div className="mt-3 rounded-2xl bg-brand-mist p-3">
                <p className="text-xs text-slate">Network</p>
                <p className="font-semibold">{current.withdrawalNetwork ?? "Not supplied"}</p>
                <p className="mt-2 text-xs text-slate">Destination address</p>
                <p className="mt-1 break-all font-mono text-xs">{current.withdrawalAddress ?? "Not supplied"}</p>
              </div>
            </dl>
            <div className="mt-5 rounded-2xl border border-line p-3">
              <p className="text-sm font-semibold">Assign custom tasks (max 3)</p>
              <p className="mt-1 text-xs text-slate">These appear on the member's withdrawal page. Dummy payments only.</p>
              <AdminBrief example={draft.amountType === "percentage" ? `For a ${money(current.amountCents)} withdrawal at ${draft.percent}%, the task amount is ${money(Math.round(current.amountCents * (draft.percent / 100)))}.` : `The member sees a fixed task amount of ${money(draft.fixedCents)}.`}>This is a live preview of the custom task being added or edited. Change the fields and the example updates with them.</AdminBrief>
              <div className="mt-3 space-y-2">
                {(current.customTasks || []).map((task) => (
                  <div key={task.id} className="rounded-xl bg-brand-mist px-3 py-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{task.name}</p>
                        <p className="text-xs text-slate">{task.status} · {task.amountType === "percentage" ? task.percent + "% of " + task.percentBasis : "$" + (task.fixedCents / 100).toFixed(2)}</p>
                      </div>
                      {task.status === "paid" ? (
                        <span className="shrink-0 text-xs font-semibold text-success">Completed</span>
                      ) : (
                        <div className="flex shrink-0 items-center gap-3">
                          <button type="button" onClick={async () => {
                            setEditingTaskId(task.id);
                            setDraft({
                              name: task.name,
                              amountType: task.amountType,
                              fixedCents: task.fixedCents,
                              percent: task.percent,
                              percentBasis: task.percentBasis,
                              rewardType: task.rewardType,
                              rewardMultiplier: task.rewardMultiplier,
                              rewardBasis: task.rewardBasis,
                              rewardFixedCents: task.rewardFixedCents,
                            });
                          }} className="text-xs font-semibold text-brand">Edit</button>
                          <button type="button" onClick={async () => {
                            const next = (current.customTasks || []).filter((t) => t.id !== task.id);
                            try {
                              await setWithdrawalTasks(current.id, next);
                              if (editingTaskId === task.id) setEditingTaskId(null);
                              toast.success("Task removed");
                            } catch (error) {
                              toast.error(error instanceof Error ? error.message : "Could not remove task.");
                            }
                          }} className="text-xs font-semibold text-danger">Remove</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {(current.customTasks || []).length < 3 || editingTaskId ? (
                <div className="mt-3 space-y-2">
                  <input className={inputClass} placeholder="Task name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                  <select className={inputClass} value={draft.amountType} onChange={(e) => setDraft({ ...draft, amountType: e.target.value as any })}>
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed amount</option>
                  </select>
                  {draft.amountType === "percentage" ? (
                    <>
                      <input className={inputClass} inputMode="numeric" placeholder="Percent" value={draft.percent} onChange={(e) => setDraft({ ...draft, percent: Math.max(0, Number(e.target.value) || 0) })} />
                      <select className={inputClass} value={draft.percentBasis} onChange={(e) => setDraft({ ...draft, percentBasis: e.target.value as any })}>
                        <option value="withdrawal_amount">% of withdrawal amount</option>
                        <option value="total_deposit">% of total deposit</option>
                        <option value="current_balance">% of withdrawable balance</option>
                        <option value="total_trading">% of total trading amount</option>
                      </select>
                    </>
                  ) : (
                    <input className={inputClass} inputMode="decimal" placeholder="Fixed USD" value={(draft.fixedCents/100).toFixed(2)} onChange={(e) => setDraft({ ...draft, fixedCents: Math.round(Number(e.target.value || 0) * 100) })} />
                  )}
                  <input className={inputClass} inputMode="numeric" placeholder="Reward multiplier" value={draft.rewardMultiplier} onChange={(e) => setDraft({ ...draft, rewardMultiplier: Math.max(1, Number(e.target.value) || 1) })} />
                  <select className={inputClass} value={draft.rewardBasis} onChange={(e) => setDraft({ ...draft, rewardBasis: e.target.value as any })}>
                    <option value="withdrawal_amount">Reward based on withdrawal</option>
                    <option value="total_deposit">Reward based on total deposit</option>
                    <option value="current_balance">Reward based on balance</option>
                    <option value="total_trading">Reward based on trading amount</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={async () => {
                      if (editingTaskId) {
                        const next = (current.customTasks || []).map((task) =>
                          task.id === editingTaskId ? { ...task, ...draft, withdrawalId: current.id } : task,
                        );
                        try {
                          await setWithdrawalTasks(current.id, next);
                          setEditingTaskId(null);
                          toast.success("Pending task updated");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not update task.");
                        }
                        return;
                      }
                      if ((current.customTasks || []).length >= 3) {
                        toast.error("A withdrawal can have a maximum of 3 tasks.");
                        return;
                      }
                      const task: CustomWithdrawalTask = {
                        ...draft,
                        id: `ct_${Date.now().toString(36)}`,
                        status: "pending",
                        createdAt: new Date().toISOString(),
                      };
                      try {
                        await setWithdrawalTasks(current.id, [...(current.customTasks || []), task]);
                        toast.success("Task assigned to member");
                      } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not assign task.");
                      }
                    }} className="h-10 w-full rounded-xl bg-brand text-sm font-semibold text-surface">{editingTaskId ? "Save task changes" : "Add task"}</button>
                    {editingTaskId ? (
                      <button type="button" onClick={() => setEditingTaskId(null)} className="h-10 w-full rounded-xl border border-line text-sm font-semibold">Cancel</button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate">Maximum of 3 tasks reached.</p>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-1">
              <button type="button" onClick={() => act("Completed")} className="h-11 rounded-xl bg-brand px-3 text-sm font-semibold text-surface whitespace-nowrap">Approve</button>
              <button type="button" onClick={() => act("Rejected")} className="h-11 rounded-xl border border-danger px-3 text-sm font-semibold text-danger whitespace-nowrap">Reject</button>
              <button type="button" onClick={() => act("Recorded")} className="col-span-2 h-11 rounded-xl border border-line px-3 text-sm font-semibold whitespace-nowrap xl:col-span-1">Mark recorded</button>
            </div>
            {current.status === "Completed" ? (
              <div className="mt-4 rounded-2xl border border-line p-3">
                <p className="text-sm font-semibold">Upload receipt</p>
                <p className="mt-1 text-xs text-slate">Member can view and download this after approval.</p>
                <input type="file" accept="image/*,.pdf" className="mt-2 text-sm" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const dataUrl = String(reader.result || "");
                    setWithdrawalReceipt(current.id, dataUrl, file.name);
                    toast.success("Receipt uploaded. Member can download it.");
                  };
                  reader.readAsDataURL(file);
                }} />
                {current.receiptName ? <p className="mt-2 text-xs text-slate">Current: {current.receiptName}</p> : null}
              </div>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}

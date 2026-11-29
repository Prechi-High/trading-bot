import { createFileRoute, Link } from "@tanstack/react-router";
import { money, Stat } from "@/components/admin/bits";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/")({
  component: AdminHome,
});

function AdminHome() {
  const tasks = useAdmin((s) => s.tasks);
  const withdrawals = useAdmin((s) => s.withdrawals);
  const deposits = useAdmin((s) => s.deposits);
  const users = useAdmin((s) => s.users);
  const pendingW = withdrawals.filter((row) => row.status === "Pending review" || row.status === "Recorded");
  const pendingD = deposits.filter((row) => row.status === "Pending");

  return (
    <div>
      <p className="text-sm text-slate">Admin Portal</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-sm text-slate">A local desk for the preview. Reviews do not move real money.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Users" value={String(users.length)} note="Sample accounts" />
        <Stat label="Active tasks" value={String(tasks.filter((task) => task.status === "active").length)} note={`${tasks.length} definitions`} />
        <Stat label="Withdrawals waiting" value={String(pendingW.length)} note={money(pendingW.reduce((sum, row) => sum + row.amountCents, 0))} />
        <Stat label="Deposits waiting" value={String(pendingD.length)} note={money(pendingD.reduce((sum, row) => sum + row.amountCents, 0))} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Jump to="/admin/tasks" title="Tasks" text="Edit play-money task definitions." />
        <Jump to="/admin/assign" title="Assign Task" text="Attach up to three tasks to a sample user." />
        <Jump to="/admin/withdrawals" title="Withdrawals" text="Approve or reject simulated requests. No fee and no address." />
        <Jump to="/admin/deposits" title="Deposits" text="Mark play-fund requests as verified." />
        <Jump to="/admin/audit" title="Transactions" text="Read the preview ledger." />
        <Jump to="/admin/settings" title="Settings" text="Minimums and review rules for this preview." />
      </div>
    </div>
  );
}

function Jump({ to, title, text }: { to: "/admin/tasks" | "/admin/assign" | "/admin/withdrawals" | "/admin/deposits" | "/admin/audit" | "/admin/settings"; title: string; text: string }) {
  return (
    <Link to={to} className="rounded-3xl border border-line bg-surface p-5">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-slate">{text}</p>
    </Link>
  );
}

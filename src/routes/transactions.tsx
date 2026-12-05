import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Download, Gift, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Shell } from "@/components/desk/shell";
import { money, signedMoney } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/transactions")({
  component: TransactionsPage,
});

type Row = {
  id: string;
  day: string;
  title: string;
  detail: string;
  when: string;
  amountCents: number;
  status: "Completed" | "Pending" | "Rejected";
  source: string;
  kind: "income" | "deposit" | "withdrawal" | "referral" | "activation";
};

const PAGE = 6;

function TransactionsPage() {
  const ledger = useDesk((s) => s.ledger);
  const assigned = useDesk((s) => s.assignedWithdrawalTasks) || [];
  const [selected, setSelected] = useState<string | null>(null);
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const rows = useMemo<Row[]>(() => {
    return ledger.map((entry) => ({
      id: entry.id,
      day: new Date(entry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      title: labelFor(entry.kind),
      detail: entry.source,
      when: new Date(entry.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      amountCents: entry.amountCents,
      status: entry.status === "rejected" ? "Rejected" : entry.status === "pending" ? "Pending" : "Completed",
      source: entry.source,
      kind: entry.kind,
    }));
  }, [ledger]);

  const filtered = rows.filter((row) => {
    if (kind !== "all" && row.kind !== kind) return false;
    if (status !== "all" && row.status !== status) return false;
    if (query && !`${row.title} ${row.detail} ${row.source}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const safePage = Math.min(page, pages - 1);
  const slice = filtered.slice(safePage * PAGE, safePage * PAGE + PAGE);
  const inflow = rows.filter((row) => row.amountCents > 0 && row.kind !== "activation").reduce((sum, row) => sum + row.amountCents, 0);
  const outflow = rows.filter((row) => row.amountCents < 0).reduce((sum, row) => sum + Math.abs(row.amountCents), 0);

  const breakdown = useMemo(() => {
    const inc = rows.filter((r) => r.kind === "income").reduce((s, r) => s + Math.abs(r.amountCents), 0);
    const dep = rows.filter((r) => r.kind === "deposit").reduce((s, r) => s + Math.abs(r.amountCents), 0);
    const ref = rows.filter((r) => r.kind === "referral").reduce((s, r) => s + Math.abs(r.amountCents), 0);
    const total = inc + dep + ref;
    if (total === 0) {
      return {
        total: 0,
        incPct: 0,
        depPct: 0,
        refPct: 0,
        inc,
        dep,
        ref,
        gradient: "#eceaf3",
      };
    }
    const incPct = Math.round((inc / total) * 100);
    const depPct = Math.round((dep / total) * 100);
    const refPct = Math.max(0, 100 - incPct - depPct);
    const s1 = incPct;
    const s2 = incPct + depPct;
    return {
      total,
      incPct,
      depPct,
      refPct,
      inc,
      dep,
      ref,
      gradient: `conic-gradient(#5646f6 0 ${s1}%, #8b7cff ${s1}% ${s2}%, #d9d4ff ${s2}% 100%)`,
    };
  }, [rows]);

  function download() {
    const header = "title,when,amount,status,source";
    const body = filtered.map((row) => `${row.title},"${row.when}",${row.amountCents / 100},${row.status},"${row.source}"`).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tradebot-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Shell>
      <h1 className="page-title font-display font-semibold tracking-tight sm:text-4xl">Transactions</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">History of your deposits, withdrawals, trading income, and referral rewards.</p>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3 lg:grid-cols-[1.2fr_repeat(3,0.7fr)]">
        <article className="card-surface live-panel rounded-[1.65rem] p-5 text-surface lg:block">
            <span className="live-orb" aria-hidden="true" />
          <h2 className="text-2xl font-semibold">Your Transaction History</h2>
          <p className="mt-2 text-sm text-white/80">Track all account activity in one place.</p>
        </article>
        <Stat label="Inflow" fullLabel="Total Inflow" value={money(inflow)} />
        <Stat label="Outflow" fullLabel="Total Outflow" value={money(outflow)} />
        <Stat label="Net" value={signedMoney(inflow - outflow)} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:flex sm:flex-wrap">
        <label className="col-span-2 flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm transition-all focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/12">
          <Search className="size-4 shrink-0 text-slate" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search history" className="w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
        </label>
        <select value={kind} onChange={(event) => { setKind(event.target.value); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-all focus:border-brand">
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="deposit">Deposits</option>
          <option value="withdrawal">Withdrawals</option>
          <option value="referral">Referrals</option>
          <option value="activation">Activations</option>
        </select>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-all focus:border-brand">
          <option value="all">All statuses</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>
        </select>
        <button
          type="button"
          onClick={download}
          className="btn-tactile col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-brand px-4 text-sm font-semibold whitespace-nowrap text-brand hover:bg-brand-soft sm:col-span-1"
        >
          <Download className="size-4" /> Export
        </button>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_16rem]">
        <div className="min-w-0 space-y-3">
          {slice.length === 0 ? (
            <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-6 text-center sm:p-8">
              <h2 className="font-semibold">No Transactions Found</h2>
              <p className="mt-2 text-sm text-slate">
                {rows.length === 0 ? "Your account has no transactions yet." : "Nothing matches these filters."}
              </p>
              {rows.length > 0 ? (
                <button type="button" onClick={() => { setKind("all"); setStatus("all"); setQuery(""); setPage(0); }} className="btn-tactile mt-4 h-11 rounded-full border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand-soft">Clear Filters</button>
              ) : (
                <Link to="/deposit" className="btn-tactile mt-4 inline-flex h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold text-surface hover:bg-brand-deep">Make a Deposit</Link>
              )}
            </article>
          ) : (
            <div className="card-surface overflow-hidden rounded-3xl border border-line bg-surface">
              <div className="hidden grid-cols-[1.4fr_1fr_0.7fr_0.7fr_0.8fr] gap-2 px-4 py-3 text-xs font-medium text-slate md:grid">
                <span>Transaction</span><span>Date & time</span><span>Amount</span><span>Status</span><span>Source</span>
              </div>
              {slice.map((row, index) => {
                const showDay = index === 0 || slice[index - 1]?.day !== row.day;
                return (
                  <div key={row.id}>
                    {showDay ? <p className="bg-brand-mist px-4 py-2 text-xs font-semibold text-slate">{row.day}</p> : null}
                    <article onClick={() => setSelected(selected === row.id ? null : row.id)} className="cursor-pointer flex items-center justify-between gap-3 border-t border-line px-4 py-3 transition-colors hover:bg-brand-mist/35 md:grid md:grid-cols-[1.4fr_1fr_0.7fr_0.7fr_0.8fr] md:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
                          <Icon kind={row.kind} />
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-semibold sm:text-base">{row.title}{assigned.some((t) => t.withdrawalId === row.id && t.status !== "paid") ? <span className="size-2 rounded-full bg-danger" /> : null}</p>
                          <p className="truncate text-xs text-slate">{row.detail}</p>
                          <p className="text-[11px] text-slate md:hidden">{row.when}</p>
                        </div>
                      </div>
                      <p className="hidden text-sm text-slate md:block md:text-ink">{row.when}</p>
                      <div className="shrink-0 text-right md:contents">
                        <p className={row.amountCents < 0 ? "font-mono text-sm font-semibold tabular-nums text-danger md:text-base" : "font-mono text-sm font-semibold tabular-nums text-success md:text-base"}>
                          {row.kind === "activation" ? money(row.amountCents) : signedMoney(row.amountCents)}
                        </p>
                        <p className={row.status === "Rejected" ? "text-[11px] font-semibold text-danger md:text-xs" : row.status === "Pending" ? "text-[11px] font-semibold text-warning md:text-xs" : "text-[11px] font-semibold text-success md:text-xs"}>
                          {row.status}
                        </p>
                      </div>
                      <p className="hidden truncate text-sm text-slate md:block">{row.source}</p>
                    </article>
                    {selected === row.id ? (
                      <div className="border-t border-line bg-brand-mist px-4 py-3 text-sm">
                        <p className="font-semibold">Status: {row.status === "Pending" ? "Under admin review" : row.status}</p>
                        {(() => {
                          const tasks = assigned.filter((t) => t.withdrawalId === row.id && t.status !== "paid");
                          return tasks.length > 0 ? (
                            <div className="mt-2">
                              <p className="text-xs font-semibold text-danger">Task assigned to this withdrawal</p>
                              {tasks.map((t) => <p key={t.id} className="mt-1 text-xs">{t.name}</p>)}
                              <a href="/withdrawal" className="mt-2 inline-block text-xs font-semibold text-brand">Complete on withdrawal page →</a>
                            </div>
                          ) : row.status === "Pending" ? <p className="mt-1 text-xs text-slate">No tasks assigned yet.</p> : null;
                        })()}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate">
            <p className="font-mono tabular-nums">Showing {filtered.length === 0 ? 0 : safePage * PAGE + 1}–{Math.min(filtered.length, safePage * PAGE + PAGE)} of {filtered.length}</p>
            <div className="flex gap-2">
              <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="btn-tactile size-10 rounded-full border border-line bg-surface hover:border-brand/40 disabled:opacity-40">‹</button>
              <span className="flex size-10 items-center justify-center rounded-full bg-brand font-mono font-semibold text-surface">{safePage + 1}</span>
              <button type="button" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} className="btn-tactile size-10 rounded-full border border-line bg-surface hover:border-brand/40 disabled:opacity-40">›</button>
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="font-semibold">Transaction Breakdown</h2>
            <div className="mx-auto mt-4 size-28 rounded-full shadow-inner" style={{ background: breakdown.gradient }} />
            <ul className="mt-4 space-y-2 text-sm text-slate">
              <li className="flex justify-between"><span>Trading income</span><span className="font-mono font-medium tabular-nums text-ink">{breakdown.incPct}%</span></li>
              <li className="flex justify-between"><span>Deposits</span><span className="font-mono font-medium tabular-nums text-ink">{breakdown.depPct}%</span></li>
              <li className="flex justify-between"><span>Referral rewards</span><span className="font-mono font-medium tabular-nums text-ink">{breakdown.refPct}%</span></li>
            </ul>
          </article>
          <article className="card-surface hidden rounded-3xl border border-line bg-surface p-5 xl:block">
            <h2 className="font-semibold">Quick Actions</h2>
            <div className="mt-3 grid grid-cols-1 gap-2">
              <button type="button" onClick={download} className="btn-tactile rounded-2xl border border-line px-3 py-3 text-sm font-medium hover:border-brand/40 hover:bg-brand-mist/40">Download history</button>
              <Link to="/tasks" className="btn-tactile rounded-2xl border border-line px-3 py-3 text-center text-sm font-medium hover:border-brand/40 hover:bg-brand-mist/40">Bonus tasks</Link>
              <Link to="/income" className="btn-tactile rounded-2xl border border-line px-3 py-3 text-center text-sm font-medium hover:border-brand/40 hover:bg-brand-mist/40">Income</Link>
            </div>
          </article>
        </aside>
      </div>
    </Shell>
  );
}

function Stat({ label, fullLabel, value }: { label: string; fullLabel?: string; value: string }) {
  return (
    <article className="card-surface rounded-2xl border border-line bg-surface p-3 sm:rounded-3xl sm:p-4">
      <p className="text-xs text-slate sm:text-sm">
        {fullLabel ? (
          <>
            <span className="sm:hidden">{label}</span>
            <span className="hidden sm:inline">{fullLabel}</span>
          </>
        ) : (
          label
        )}
      </p>
      <p className="mt-0.5 truncate font-mono text-base font-semibold tabular-nums sm:mt-1 sm:text-2xl">{value}</p>
    </article>
  );
}

function Icon({ kind }: { kind: Row["kind"] }) {
  const className = "size-4 text-brand";
  if (kind === "withdrawal") return <ArrowUpFromLine className={className} />;
  if (kind === "referral") return <Gift className={className} />;
  return <ArrowDownToLine className={className} />;
}

function labelFor(kind: Row["kind"]) {
  if (kind === "income") return "Trading Income";
  if (kind === "deposit") return "Deposit";
  if (kind === "withdrawal") return "Withdrawal";
  if (kind === "referral") return "Referral Reward";
  return "Activation";
}

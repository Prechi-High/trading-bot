import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Download, Gift, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Shell } from "@/components/desk/shell";
import { money, signedMoney } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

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
  status: "Completed" | "Recorded";
  source: string;
  kind: "income" | "deposit" | "withdrawal" | "referral" | "activation";
};

const PAGE = 6;

function TransactionsPage() {
  const ledger = useDesk((s) => s.ledger);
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
      status: "Completed" as const,
      source: entry.kind === "withdrawal" ? "Simulation" : entry.kind === "deposit" ? "Play balance" : "Desk",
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
  const inflow = rows.filter((row) => row.amountCents > 0).reduce((sum, row) => sum + row.amountCents, 0);
  const outflow = rows.filter((row) => row.amountCents < 0).reduce((sum, row) => sum + Math.abs(row.amountCents), 0);

  function download() {
    const header = "title,when,amount,status,source";
    const body = filtered.map((row) => `${row.title},${row.when},${row.amountCents / 100},${row.status},${row.source}`).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tradebot-simulation-history.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Shell>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Transactions</h1>
      <p className="mt-1 text-sm text-slate">History of play deposits, simulated withdrawals, income, and referral rewards. Nothing here left this device.</p>

      <div className="mt-5 grid gap-3 lg:grid-cols-[1.2fr_repeat(3,0.7fr)]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-5 text-surface">
          <h2 className="text-2xl font-semibold">Your Transaction History</h2>
          <p className="mt-2 text-sm text-white/80">Track simulated activity in one place.</p>
        </article>
        <Stat label="Total Inflow" value={money(inflow)} />
        <Stat label="Total Outflow" value={money(outflow)} />
        <Stat label="Net" value={signedMoney(inflow - outflow)} />
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm">
          <Search className="size-4 text-slate" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search history" className="w-full bg-transparent outline-none" />
        </label>
        <select value={kind} onChange={(event) => { setKind(event.target.value); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="deposit">Deposits</option>
          <option value="withdrawal">Withdrawals</option>
          <option value="referral">Referrals</option>
        </select>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
          <option value="all">All statuses</option>
          <option value="Completed">Completed</option>
        </select>
        <button type="button" onClick={download} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-brand px-3 text-sm font-semibold text-brand">
          <Download className="size-4" /> Export
        </button>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_16rem]">
        <div className="min-w-0 space-y-3">
          {slice.length === 0 ? (
            <article className="rounded-3xl border border-line bg-surface p-8 text-center">
              <h2 className="font-semibold">No Transactions Found</h2>
              <p className="mt-2 text-sm text-slate">Nothing matches these filters.</p>
              <button type="button" onClick={() => { setKind("all"); setStatus("all"); setQuery(""); setPage(0); }} className="mt-4 h-10 rounded-full border border-brand px-4 text-sm font-semibold text-brand">Clear Filters</button>
            </article>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-line bg-surface">
              <div className="hidden grid-cols-[1.4fr_1fr_0.7fr_0.7fr_0.8fr] gap-2 px-4 py-3 text-xs font-medium text-slate md:grid">
                <span>Transaction</span><span>Date & time</span><span>Amount</span><span>Status</span><span>Source</span>
              </div>
              {slice.map((row, index) => {
                const showDay = index === 0 || slice[index - 1]?.day !== row.day;
                return (
                  <div key={row.id}>
                    {showDay ? <p className="bg-brand-mist px-4 py-2 text-xs font-medium text-slate">{row.day}</p> : null}
                    <article className="grid gap-2 border-t border-line px-4 py-3 md:grid-cols-[1.4fr_1fr_0.7fr_0.7fr_0.8fr] md:items-center">
                      <div className="flex min-w-0 items-start gap-3">
                        <Icon kind={row.kind} />
                        <div className="min-w-0">
                          <p className="font-semibold">{row.title}</p>
                          <p className="truncate text-xs text-slate">{row.detail}</p>
                        </div>
                      </div>
                      <p className="text-sm text-slate md:text-ink">{row.when}</p>
                      <p className={row.amountCents < 0 ? "font-semibold text-danger" : "font-semibold text-success"}>{signedMoney(row.amountCents)}</p>
                      <p className="text-xs font-semibold text-success">{row.status}</p>
                      <p className="text-sm text-slate">{row.source}</p>
                    </article>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate">
            <p>Showing {filtered.length === 0 ? 0 : safePage * PAGE + 1}–{Math.min(filtered.length, safePage * PAGE + PAGE)} of {filtered.length}</p>
            <div className="flex gap-2">
              <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="size-9 rounded-full border border-line disabled:opacity-40">‹</button>
              <span className="flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-surface">{safePage + 1}</span>
              <button type="button" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} className="size-9 rounded-full border border-line disabled:opacity-40">›</button>
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Transaction Breakdown</h2>
            <div className="mx-auto mt-4 size-28 rounded-full" style={{ background: "conic-gradient(#5646f6 0 65%, #8b7cff 65% 91%, #d9d4ff 91% 100%)" }} />
            <ul className="mt-4 space-y-1 text-sm text-slate">
              <li>Trading income</li>
              <li>Play deposits</li>
              <li>Referral rewards</li>
            </ul>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Quick Actions</h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 xl:grid-cols-1">
              <button type="button" onClick={download} className="rounded-2xl border border-line px-3 py-3 text-sm font-medium">Download history</button>
              <Link to="/tasks" className="rounded-2xl border border-line px-3 py-3 text-center text-sm font-medium">Bonus tasks</Link>
              <Link to="/income" className="rounded-2xl border border-line px-3 py-3 text-center text-sm font-medium">Income</Link>
            </div>
          </article>
        </aside>
      </div>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-line bg-surface p-4">
      <p className="text-sm text-slate">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </article>
  );
}

function Icon({ kind }: { kind: Row["kind"] }) {
  const className = "mt-0.5 size-4 text-brand";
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

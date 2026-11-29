import { createFileRoute } from "@tanstack/react-router";
import { LEVELS, rangeLabel } from "@/lib/desk/model";

export const Route = createFileRoute("/admin/trading")({
  component: TradingAdmin,
});

function TradingAdmin() {
  return (
    <div>
      <p className="text-sm text-slate">Admin Portal / Trading</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Trading plans</h1>
      <p className="mt-1 text-sm text-slate">The plans members can activate. Rates are simulated. No orders are sent to a market.</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {LEVELS.map((level) => (
          <article key={level.id} className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">{level.name}</h2>
            <p className="mt-1 text-sm text-slate">{rangeLabel(level)}</p>
            <p className="mt-3 text-2xl font-semibold">{(level.rateBps / 100).toFixed(2)}%</p>
            <p className="text-xs text-slate">Shown daily rate inside the simulation</p>
          </article>
        ))}
      </div>
    </div>
  );
}

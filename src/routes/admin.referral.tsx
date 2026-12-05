import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Field, inputClass } from "@/components/admin/bits";
import { useAdmin, type AdminReferralConfig } from "@/lib/admin/store";
import { formatReferralRewardLabel, type ReferralMilestone } from "@/lib/desk/model";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/referral")({
  component: AdminReferralPage,
});

function AdminReferralPage() {
  const referralConfig = useAdmin((s) => s.referralConfig);
  const updateConfig = useAdmin((s) => s.updateReferralConfig);
  const saveMilestone = useAdmin((s) => s.saveReferralMilestone);
  const deleteMilestone = useAdmin((s) => s.deleteReferralMilestone);

  const [draftConfig, setDraftConfig] = useState<AdminReferralConfig>(referralConfig);
  const [editingMilestone, setEditingMilestone] = useState<ReferralMilestone | null>(null);

  useEffect(() => {
    setDraftConfig(referralConfig);
  }, [referralConfig]);

  const sortedMilestones = useMemo(
    () => [...referralConfig.milestones].sort((a, b) => a.count - b.count),
    [referralConfig.milestones],
  );

  function handleSaveConfig() {
    updateConfig({
      rewardType: draftConfig.rewardType,
      rewardValue: Number.isFinite(draftConfig.rewardValue) ? Math.max(0, draftConfig.rewardValue) : 0,
    });
    toast.success("Referral commission configuration saved.");
  }

  function handleSaveMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMilestone) return;
    const cleanCount = Math.max(1, Math.round(editingMilestone.count || 1));
    const cleanValue = Math.max(0, Number(editingMilestone.value || 0));
    saveMilestone({
      ...editingMilestone,
      title: editingMilestone.title.trim() || `Tier ${cleanCount}`,
      count: cleanCount,
      value: cleanValue,
    });
    toast.success("Referral milestone saved.");
    setEditingMilestone(null);
  }

  return (
    <div>
      <p className="text-xs text-slate sm:text-sm">System / Referrals & Commissions</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Referral Program Management</h1>
      <p className="mt-1 text-sm text-slate">
        Configure per-referral commission rules and progressive milestone tiers. Percentage rewards calculate against the activated trading level amount.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Referral Commission Rule</h2>
          <p className="text-xs text-slate">
            Applies when a referred member funds their account and activates a trading level.
          </p>
          <div className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              Commission Reward Type
              <select
                value={draftConfig.rewardType}
                onChange={(e) =>
                  setDraftConfig({
                    ...draftConfig,
                    rewardType: e.target.value as "fixed" | "percentage",
                  })
                }
                className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm"
              >
                <option value="fixed">Fixed Amount ($)</option>
                <option value="percentage">Percentage of Activated Level Amount (%)</option>
              </select>
            </label>
            <Field
              label={
                draftConfig.rewardType === "fixed"
                  ? "Fixed Commission Amount ($)"
                  : "Commission Percentage of Activated Level (%)"
              }
            >
              <input
                className={inputClass}
                inputMode="decimal"
                value={draftConfig.rewardValue}
                onChange={(e) =>
                  setDraftConfig({
                    ...draftConfig,
                    rewardValue: Number(e.target.value || 0),
                  })
                }
              />
            </Field>
            <p className="text-xs text-slate">
              {draftConfig.rewardType === "percentage"
                ? "Members receive this percentage calculated directly from the dollar amount of the level activated by their invitee."
                : "Members receive this flat dollar amount once their invitee activates a qualifying level or completes a qualifying deposit."}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-surface hover:bg-brand-deep"
              >
                Save Commission Settings
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Referral Milestones</h2>
              <p className="text-xs text-slate">
                Progressive targets unlocked by active referrals (fixed or % of activated level).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingMilestone({
                  id: `milestone_${Date.now()}`,
                  count: (sortedMilestones[sortedMilestones.length - 1]?.count ?? 0) + 5,
                  title: "Ambassador Tier",
                  rewardType: "fixed",
                  value: 50,
                  status: "active",
                })
              }
              className="h-10 shrink-0 rounded-xl bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15"
            >
              + Add Milestone
            </button>
          </div>

          <ul className="mt-4 divide-y divide-line">
            {sortedMilestones.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">{m.title}</p>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        m.status === "active" ? "text-success" : "text-slate",
                      )}
                    >
                      · {m.status === "active" ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate tabular-nums">
                    {m.count} active referral{m.count === 1 ? "" : "s"} ·{" "}
                    <span className="font-medium text-ink">
                      {formatReferralRewardLabel(m.rewardType, m.value)}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMilestone(m)}
                    className="h-9 rounded-lg border border-line px-3 text-xs font-medium hover:bg-brand-mist"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteMilestone(m.id);
                      toast.success("Milestone deleted.");
                    }}
                    className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-danger hover:bg-danger/10"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </article>
      </div>

      {editingMilestone ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSaveMilestone}
            className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold">Configure Referral Milestone</h3>
            <div className="mt-4 space-y-3">
              <label className="block text-sm font-medium">
                Milestone Name
                <input
                  required
                  value={editingMilestone.title}
                  onChange={(e) =>
                    setEditingMilestone({ ...editingMilestone, title: e.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Required Active Referrals
                <input
                  type="number"
                  min={1}
                  required
                  value={editingMilestone.count}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      count: Number(e.target.value),
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Reward Type
                <select
                  value={editingMilestone.rewardType}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      rewardType: e.target.value as "fixed" | "percentage",
                    })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm"
                >
                  <option value="fixed">Fixed Amount ($)</option>
                  <option value="percentage">Percentage of Activated Level Amount (%)</option>
                </select>
              </label>
              {editingMilestone.rewardType === "percentage" ? (
                <label className="block text-sm font-medium">
                  Percentage based on
                  <select
                    value={editingMilestone.percentBasis || "user_deposit"}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, percentBasis: e.target.value as any })}
                    className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm"
                  >
                    <option value="user_deposit">User's deposit</option>
                  </select>
                </label>
              ) : null}
              <label className="block text-sm font-medium">
                When is the reward paid?
                <select
                  value={editingMilestone.rewardTiming || "first_deposit"}
                  onChange={(e) => setEditingMilestone({ ...editingMilestone, rewardTiming: e.target.value as any })}
                  className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm"
                >
                  <option value="first_deposit">Only on the referred user's first deposit</option>
                  <option value="every_deposit">On every deposit by the referred user</option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                {editingMilestone.rewardType === "fixed"
                  ? "Fixed amount per referral ($)"
                  : "Percentage of the referred user's deposit (%)"}
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={editingMilestone.value}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      value: Number(e.target.value),
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Status
                <select
                  value={editingMilestone.status}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      status: e.target.value as "active" | "inactive",
                    })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Paused</option>
                </select>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMilestone(null)}
                className="h-11 rounded-xl border border-line px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-surface hover:bg-brand-deep"
              >
                Save Milestone
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

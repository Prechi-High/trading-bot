import { createFileRoute } from "@tanstack/react-router";
import { Check, Clock, Gift, Link2, Sparkles, Target, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CopyActionButton } from "@/components/desk/ai-visuals";
import { Shell } from "@/components/desk/shell";
import {
  DEFAULT_LEVELS,
  DEFAULT_REFERRAL_MILESTONES,
  compactMoney,
  formatReferralRewardLabel,
  formatReferralValue,
  levelById,
  money,
  type ReferralMilestone,
} from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/referral")({
  component: ReferralPage,
});

function ReferralPage() {
  const profile = useDesk((s) => s.profile);
  const referrals = useDesk((s) => s.referrals);
  const ledger = useDesk((s) => s.ledger);
  const referralConfig = useDesk((s) => s.referralConfig);
  const claimedMilestoneIds = useDesk((s) => s.claimedMilestoneIds);
  const cycle = useDesk((s) => s.cycle);
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const claimMilestone = useDesk((s) => s.claimMilestone);
  const [origin, setOrigin] = useState("https://allyinvest.app");
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimedAnimationId, setClaimedAnimationId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  const code = profile.code || "—";
  const link = profile.code ? `${origin}/signup?ref=${profile.code}` : `${origin}/signup`;

  const activeMilestones = useMemo(() => {
    const list = referralConfig?.milestones?.length
      ? referralConfig.milestones
      : DEFAULT_REFERRAL_MILESTONES;
    return list.filter((m) => m.status === "active").sort((a, b) => a.count - b.count);
  }, [referralConfig?.milestones]);

  const claimedSet = useMemo(
    () => new Set(Array.isArray(claimedMilestoneIds) ? claimedMilestoneIds : []),
    [claimedMilestoneIds],
  );

  const { activeCount, pendingCount, thisWeekCount, earnedCents } = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    const weekCount = referrals.filter(
      (r) => r.joinedAt && new Date(r.joinedAt).getTime() >= weekAgo,
    ).length;
    const active = referrals.filter((r) => r.status === "active").length;
    const pending = referrals.length - active;
    const earned = ledger
      .filter((e) => e.kind === "referral" && e.status === "completed")
      .reduce((sum, e) => sum + e.amountCents, 0);
    return {
      activeCount: active,
      pendingCount: pending,
      thisWeekCount: weekCount,
      earnedCents: earned,
    };
  }, [ledger, referrals]);

  const nextMilestone = useMemo<ReferralMilestone | null>(() => {
    if (activeMilestones.length === 0) return null;
    return (
      activeMilestones.find((m) => !claimedSet.has(m.id)) ??
      activeMilestones[activeMilestones.length - 1]
    );
  }, [activeMilestones, claimedSet]);

  const milestoneProgress = useMemo(() => {
    const map = new Map<string, number>();
    let consumed = 0;
    let started = true;
    for (const milestone of activeMilestones) {
      if (!started) { map.set(milestone.id, 0); continue; }
      const progress = Math.max(0, activeCount - consumed);
      const capped = Math.min(progress, milestone.count);
      map.set(milestone.id, capped);
      if (progress >= milestone.count) consumed += milestone.count;
      else started = false;
    }
    return map;
  }, [activeCount, activeMilestones]);

  const nextMilestonePct = useMemo(() => {
    if (!nextMilestone || nextMilestone.count <= 0) return 0;
    return Math.min(100, Math.round(((milestoneProgress.get(nextMilestone.id) ?? 0) / nextMilestone.count) * 100));
  }, [milestoneProgress, nextMilestone]);

  const allClaimed =
    activeMilestones.length > 0 && activeMilestones.every((m) => claimedSet.has(m.id));

  const avatarInitials = useMemo(() => {
    const userInit =
      profile.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "TR";
    const refInits = referrals.slice(0, 2).map((r) =>
      r.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    );
    return [userInit, ...refInits];
  }, [profile.name, referrals]);

  const commissionRule = formatReferralRewardLabel(
    referralConfig?.rewardType ?? "fixed",
    referralConfig?.rewardValue ?? 0,
  );

  async function handleClaimMilestone(milestoneId: string) {
    if (claimingId) return;
    setClaimingId(milestoneId);
    const res = await claimMilestone(milestoneId);
    setClaimingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setClaimedAnimationId(milestoneId);
    window.setTimeout(() => setClaimedAnimationId(null), 1800);
    toast.success(`${res.title} claimed — ${money(res.amountCents)} added to withdrawable balance.`);
  }

  return (
    <Shell>
      <h1 className="page-title font-display font-semibold tracking-tight sm:text-4xl">Referral Hub</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">
        Invite friends, track active level activations, and unlock progressive milestone rewards.
      </p>

      <div className="mt-4 grid min-w-0 gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.3fr_1fr_0.8fr]">
        <article className="card-surface live-panel rounded-[1.65rem] p-4 text-surface sm:p-6">
            <span className="live-orb" aria-hidden="true" />
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-white/85 uppercase">
              <Users className="size-3.5" /> Refer & Earn
            </span>
            <h2 className="mt-3 text-xl font-semibold sm:mt-4 sm:text-3xl">
              Grow Together, Earn More
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/85 sm:mt-2 sm:text-sm">
              Share your invite link with friends. Once an invitee activates a trading level, you earn a referral reward—configured as a fixed bonus or a percentage of the activated level amount—plus milestone bonuses.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wider text-white/70 uppercase">
                Current Commission Rate
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums sm:text-base">
                {commissionRule}
              </p>
            </div>
            <div className="hidden gap-2 sm:flex">
              {avatarInitials.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="flex size-10 items-center justify-center rounded-xl bg-white/15 text-xs font-semibold backdrop-blur-xs"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className="card-surface surface-panel min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <Link2 className="size-4 shrink-0 text-brand" /> Your Referral Link
          </h2>
          <p className="mt-0.5 text-xs text-slate sm:text-sm">
            Share this link with friends to join Ally Invest.
          </p>
          <CopyRow value={link} label="Link" />
          <div className="mt-4 border-t border-line/70 pt-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Gift className="size-4 shrink-0 text-brand" /> Your Referral Code
            </h3>
            <CopyRow value={code} label="Code" mono />
          </div>
        </article>

        <article className="card-surface flex min-w-0 flex-col justify-between rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div>
            <p className="flex items-center gap-2 text-xs text-slate sm:text-sm">
              <Users className="size-4 text-brand" /> Active Referrals
            </p>
            <p className="mt-1.5 flex items-baseline gap-3 font-mono text-3xl font-semibold tabular-nums sm:mt-2 sm:text-4xl">
              {activeCount}
              <span className="font-sans text-xs font-semibold text-success">
                +{thisWeekCount} this week
              </span>
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line/70 pt-4 text-sm">
            <div className="min-w-0">
              <p className="text-xs text-slate">Rewards Earned</p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                {money(earnedCents)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-xs text-slate">
                <Clock className="size-3 shrink-0" /> Pending
              </p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                {pendingCount}
              </p>
            </div>
          </div>
        </article>
      </div>

      <div className="mt-3 grid min-w-0 gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1.05fr_1fr]">
        <article className="card-surface surface-panel min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl icon-tile">
              <Target className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold tracking-tight sm:text-lg">
                  Referral Milestones
                </h2>
                <div className="shrink-0 text-right">
                  <span className="font-mono text-xs font-semibold text-brand tabular-nums sm:text-sm">
                    {activeCount} active
                  </span>
                  {pendingCount > 0 ? (
                    <span className="ml-1.5 text-[11px] text-slate tabular-nums">
                      · {pendingCount} pending
                    </span>
                  ) : null}
                </div>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate sm:text-sm">
                Unlock tier rewards as invitees activate levels. Payouts are issued as fixed bonuses or a percentage of the activated level amount.
              </p>
            </div>
          </div>

          {nextMilestone ? (
            <div className="mt-5 rounded-2xl bg-brand-mist px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-brand uppercase">
                    <Sparkles className="size-3" />
                    {allClaimed ? "All Tiers Completed" : "Next Milestone Target"}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-ink sm:text-base">
                    {nextMilestone.title}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-semibold text-ink tabular-nums sm:text-base">
                    {formatReferralRewardLabel(nextMilestone.rewardType, nextMilestone.value)}
                  </p>
                  <p className="text-[11px] text-slate tabular-nums">
                    {(milestoneProgress.get(nextMilestone.id) ?? 0)} of {nextMilestone.count} this milestone
                  </p>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${allClaimed ? 100 : nextMilestonePct}%` }}
                />
              </div>
            </div>
          ) : null}

          {activeMilestones.length === 0 ? (
            <p className="mt-5 border-t border-line pt-5 text-sm text-slate">
              No referral milestones are active right now. Direct referral commissions still apply on each activated invitee.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {activeMilestones.map((m, idx) => {
                const progress = milestoneProgress.get(m.id) ?? 0;
                const reached = progress >= m.count;
                const isClaimed = claimedSet.has(m.id);
                const isNext = !isClaimed && nextMilestone?.id === m.id;
                const remaining = Math.max(0, m.count - progress);
                const basisHint =
                  m.rewardType === "percentage"
                    ? `${formatReferralValue(m.rewardType, m.value)} of activated level amount`
                    : "Fixed milestone bonus";
                const fallbackLevelCents =
                  cycle?.amountCents || levelById(1, levels).minCents;
                const canClaim = reached && !isClaimed && (m.rewardType === "fixed" || fallbackLevelCents > 0 || activeCount > 0);

                return (
                  <li
                    key={m.id}
                    className="flex flex-col gap-2.5 py-4 first:pt-2 last:pb-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums transition-colors",
                          isClaimed
                            ? "bg-success/12 text-success"
                            : reached
                              ? "bg-brand text-ink"
                              : isNext
                                ? "icon-tile"
                                : "bg-brand-mist text-slate",
                        )}
                      >
                        {isClaimed ? (
                          <Check className="size-4" />
                        ) : (
                          String(idx + 1).padStart(2, "0")
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink sm:text-base">
                          {m.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate tabular-nums">
                          {m.count} active referral{m.count === 1 ? "" : "s"} · {basisHint}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-sm font-semibold text-ink tabular-nums sm:text-base">
                          {formatReferralValue(m.rewardType, m.value)}
                        </p>
                        <p className="text-[11px] text-slate">
                          {m.rewardType === "percentage" ? "of level" : "fixed"}
                        </p>
                      </div>

                      {isClaimed ? (
                        <span className="inline-flex items-center justify-end gap-1 text-xs font-semibold text-success sm:min-w-20">
                          <Check className="size-3.5" /> Claimed
                        </span>
                      ) : canClaim ? (
                        <button
                          type="button"
                          onClick={() => handleClaimMilestone(m.id)}
                          className="btn-tactile h-9 rounded-xl bg-brand px-3.5 text-xs font-semibold whitespace-nowrap text-surface shadow-xs hover:bg-brand-deep"
                        >
                          Claim
                        </button>
                      ) : (
                        <span className="text-right text-xs font-medium text-slate tabular-nums sm:min-w-20">
                          {progress === 0 && remaining === m.count ? "Not started" : `${remaining} more`}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article className="card-surface min-w-0 overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="px-4 pt-4 sm:px-6 sm:pt-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
                <Users className="size-5 shrink-0 text-brand" /> Referred Users
              </h2>
              <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-brand sm:text-sm">
                {referrals.length} total
              </span>
            </div>
            <p className="mt-1 text-xs text-slate sm:text-sm">
              Invitees become active once they fund their account and activate a level.
            </p>
          </div>

          {referrals.length === 0 ? (
            <div className="px-4 py-8 sm:px-6">
              <p className="text-sm text-slate">
                No referred users yet. Share your referral link or code above—registered friends will appear here as Pending until they activate a trading level.
              </p>
            </div>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line md:hidden">
                {referrals.map((user) => {
                  const init = user.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const joined = user.joinedAt
                    ? new Date(user.joinedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Recently";
                  const isActive = user.status === "active";
                  const levelHint = user.activatedLevelCents
                    ? `${compactMoney(user.activatedLevelCents)} level`
                    : null;
                  return (
                    <li
                      key={user.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-brand-mist/40"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                          {init}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{user.name}</p>
                          <p className="text-xs text-slate">
                            {joined}
                            {levelHint ? ` · ${levelHint}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        {isActive && (user.rewardCents ?? 0) > 0 ? (
                          <p className="font-mono font-semibold tabular-nums text-success">
                            {money(user.rewardCents ?? 0)}
                          </p>
                        ) : (
                          <p className="text-xs font-medium text-slate">Pending</p>
                        )}
                        <span
                          className={cn(
                            "text-[11px] font-semibold",
                            isActive ? "text-success" : "text-warning",
                          )}
                        >
                          {isActive ? "Active" : "Awaiting Level"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-brand-mist/60 text-slate">
                    <tr>
                      <th className="px-6 py-2.5 font-medium">User</th>
                      <th className="px-3 py-2.5 font-medium">Joined</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-6 py-2.5 text-right font-medium">Commission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {referrals.map((user) => {
                      const init = user.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      const joined = user.joinedAt
                        ? new Date(user.joinedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Recently";
                      const isActive = user.status === "active";
                      const levelHint = user.activatedLevelCents
                        ? `${compactMoney(user.activatedLevelCents)} level`
                        : null;
                      return (
                        <tr
                          key={user.id}
                          className="border-t border-line transition-colors hover:bg-brand-mist/35"
                        >
                          <td className="px-6 py-3">
                            <span className="mr-2.5 inline-flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                              {init}
                            </span>
                            <span className="font-medium">{user.name}</span>
                          </td>
                          <td className="px-3 py-3 text-slate tabular-nums">{joined}</td>
                          <td className="px-3 py-3">
                            <span
                              className={cn(
                                "text-xs font-semibold",
                                isActive ? "text-success" : "text-warning",
                              )}
                            >
                              {isActive ? "Active" : "Awaiting Level"}
                            </span>
                            {levelHint ? (
                              <span className="block text-[11px] text-slate tabular-nums">
                                {levelHint}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums">
                            {isActive && (user.rewardCents ?? 0) > 0 ? (
                              <span className="text-success">{money(user.rewardCents ?? 0)}</span>
                            ) : (
                              <span className="font-sans text-xs font-medium text-slate">
                                Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </article>
      </div>
    </Shell>
  );
}

function CopyRow({ value, label, mono }: { value: string; label: string; mono?: boolean }) {
  return (
    <div className="mt-2 flex h-12 w-full max-w-full min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-line bg-brand-mist pr-1.5 pl-3 transition-colors focus-within:border-brand">
      <span
        className={cn("min-w-0 flex-1 truncate text-sm font-medium", mono && "font-mono")}
        title={value}
      >
        {value}
      </span>
      <CopyActionButton
        value={value}
        ariaLabel={`Copy ${label}`}
        onCopied={() => toast.success(`${label} copied`)}
      />
    </div>
  );
}

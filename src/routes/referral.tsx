import { createFileRoute } from "@tanstack/react-router";
import { Check, Clock, Copy, Gift, Link2, Lock, Target, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { REFERRAL_GOAL, REFERRAL_REWARD_CENTS, REFERRAL_SIGNUP_BONUS_CENTS, money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/referral")({
  component: ReferralPage,
});

function ReferralPage() {
  const profile = useDesk((s) => s.profile);
  const referrals = useDesk((s) => s.referrals);
  const ledger = useDesk((s) => s.ledger);
  const milestoneClaimed = useDesk((s) => s.milestoneClaimed);
  const claimMilestone = useDesk((s) => s.claimMilestone);
  const [origin, setOrigin] = useState("https://tradebot.app");

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  const code = profile.code || "—";
  const link = profile.code ? `${origin}/signup?ref=${profile.code}` : `${origin}/signup`;

  const { thisWeekCount, earnedCents, pendingCents } = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    const weekCount = referrals.filter((r) => r.joinedAt && new Date(r.joinedAt).getTime() >= weekAgo).length;
    const earned = ledger
      .filter((e) => e.kind === "referral" && e.status === "completed")
      .reduce((sum, e) => sum + e.amountCents, 0);
    const pending = referrals.length >= REFERRAL_GOAL && !milestoneClaimed ? REFERRAL_REWARD_CENTS : 0;
    return { thisWeekCount: weekCount, earnedCents: earned, pendingCents: pending };
  }, [ledger, milestoneClaimed, referrals]);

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

  const progressPct = Math.min(100, Math.round((referrals.length / REFERRAL_GOAL) * 100));
  const canClaim = referrals.length >= REFERRAL_GOAL && !milestoneClaimed;

  function copy(value: string, label: string) {
    void navigator.clipboard.writeText(value).then(
      () => toast.success(`${label} copied`),
      () => toast.error("Couldn’t copy"),
    );
  }

  function handleClaim() {
    const res = claimMilestone();
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`${money(REFERRAL_REWARD_CENTS)} milestone bonus credited!`);
  }

  return (
    <Shell>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Referral Hub</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Invite friends, grow your network, and earn rewarding bonuses.</p>

      <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.3fr_1fr_0.8fr]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6a4ff5] to-[#3a22c4] p-4 text-surface sm:p-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Users className="size-3.5" /> Refer & Earn
          </span>
          <h2 className="mt-3 text-xl font-semibold sm:mt-4 sm:text-3xl">Grow Together, Earn More</h2>
          <p className="mt-1.5 max-w-sm text-xs text-white/80 sm:mt-2 sm:text-sm">
            Invite friends using your code and earn {money(REFERRAL_SIGNUP_BONUS_CENTS)} per signup plus milestone bonuses.
          </p>
          <div className="mt-5 hidden gap-3 sm:flex">
            {avatarInitials.map((item, idx) => (
              <span key={`${item}-${idx}`} className="flex size-14 items-center justify-center rounded-2xl bg-white/15 text-sm font-semibold">
                {item}
              </span>
            ))}
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Link2 className="size-4 text-brand" /> Your Referral Link</h2>
          <p className="text-xs text-slate sm:text-sm">Share this link with friends to join TradeBot.</p>
          <CopyRow value={link} onCopy={() => copy(link, "Link")} />
          <h3 className="mt-4 flex items-center gap-2 text-sm font-semibold"><Gift className="size-4 text-brand" /> Your Referral Code</h3>
          <CopyRow value={code} onCopy={() => copy(code, "Code")} />
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <p className="flex items-center gap-2 text-xs text-slate sm:text-sm"><Users className="size-4 text-brand" /> Total Referrals</p>
          <p className="mt-1.5 flex items-center gap-3 text-3xl font-semibold tabular-nums sm:mt-2 sm:text-4xl">
            {referrals.length}
            <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">
              +{thisWeekCount} this week
            </span>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate sm:text-sm">Rewards Earned</p>
              <p className="text-lg font-semibold tabular-nums">{money(earnedCents)}</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs text-slate sm:text-sm"><Clock className="size-3" /> Claimable</p>
              <p className="text-lg font-semibold tabular-nums">{money(pendingCents)}</p>
            </div>
          </div>
        </article>
      </div>

      <div className="mt-3 grid min-w-0 gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg"><Target className="size-5 text-brand" /> Referral Milestone</h2>
            <span className="text-sm font-semibold tabular-nums text-brand">{referrals.length} / {REFERRAL_GOAL} goal</span>
          </div>
          <p className="text-xs text-slate sm:text-sm">Reach referral targets and claim your rewards.</p>
          <ul className="mt-4 space-y-2.5 sm:space-y-3">
            <Milestone
              done={referrals.length >= 1}
              title="1 Referral"
              text={`Earn ${money(REFERRAL_SIGNUP_BONUS_CENTS)} per referral signup`}
              badge={referrals.length >= 1 ? "Reached" : `${referrals.length} of 1`}
            />
            <Milestone
              done={referrals.length >= 3}
              title="3 Referrals"
              text="Unlock Referral Task eligibility"
              badge={referrals.length >= 3 ? "Reached" : `${referrals.length} of 3`}
            />
            <li className="rounded-2xl border border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{REFERRAL_GOAL} Referrals</p>
                  <p className="text-xs text-slate sm:text-sm">Get a {money(REFERRAL_REWARD_CENTS)} milestone bonus</p>
                </div>
                {milestoneClaimed ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">
                    <Check className="size-3" /> Claimed
                  </span>
                ) : canClaim ? (
                  <button type="button" onClick={handleClaim} className="min-h-10 shrink-0 rounded-xl bg-brand px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-surface">
                    Claim {money(REFERRAL_REWARD_CENTS)}
                  </button>
                ) : (
                  <span className="shrink-0 text-sm font-medium tabular-nums text-brand">{referrals.length} of {REFERRAL_GOAL}</span>
                )}
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-brand-soft">
                <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </li>
            <li className="flex items-center justify-between gap-2 rounded-2xl bg-paper p-3 text-slate">
              <div>
                <p className="font-semibold">10 Referrals</p>
                <p className="text-xs sm:text-sm">Partner Ambassador Tier</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-2 py-1 text-xs font-semibold tabular-nums">
                {referrals.length >= 10 ? <><Check className="size-3 text-success" /> Unlocked</> : <><Lock className="size-3" /> {referrals.length} / 10</>}
              </span>
            </li>
          </ul>
        </article>
        <div className="space-y-3 sm:space-y-4">
          <article className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand sm:size-14"><Gift className="size-6 sm:size-7" /></span>
              <div>
                <p className="text-xs text-slate sm:text-sm">Milestone Reward</p>
                <p className="text-xl font-semibold tabular-nums sm:text-2xl">{money(REFERRAL_REWARD_CENTS)} Bonus</p>
                <p className="text-xs text-slate sm:text-sm">
                  {milestoneClaimed ? "Bonus credited to withdrawable balance." : `Reach ${REFERRAL_GOAL} referrals to unlock.`}
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-brand-mist px-3 py-2 sm:min-w-36">
              <p className="text-xs font-medium tabular-nums sm:text-sm">{referrals.length} of {REFERRAL_GOAL} referrals</p>
              <div className="mt-2 h-1.5 rounded-full bg-white">
                <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </article>
          <article className="overflow-hidden rounded-3xl border border-line bg-surface">
            <div className="flex flex-wrap items-start justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg"><Users className="size-5 text-brand" /> Referred Users</h2>
                <p className="text-xs text-slate sm:text-sm">People who joined using your referral link or code.</p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-brand sm:text-sm">{referrals.length} total</span>
            </div>
            {referrals.length === 0 ? (
              <p className="p-4 text-sm text-slate sm:p-5">No referred users yet. Share your link above so friends can sign up with your code.</p>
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
                      ? new Date(user.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                      : "Active";
                    return (
                      <li key={user.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{init}</span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{user.name}</p>
                            <p className="text-xs text-slate">{joined}</p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-semibold tabular-nums text-success">{money(user.rewardCents ?? REFERRAL_SIGNUP_BONUS_CENTS)}</p>
                          <span className="inline-block rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">Active</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="text-slate">
                      <tr>
                        <th className="px-5 py-2 font-medium">User</th>
                        <th className="px-3 py-2 font-medium">Joined On</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-5 py-2 font-medium">Reward</th>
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
                          ? new Date(user.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                          : "Active";
                        return (
                          <tr key={user.id} className="border-t border-line">
                            <td className="px-5 py-3">
                              <span className="mr-2 inline-flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{init}</span>
                              {user.name}
                            </td>
                            <td className="px-3 py-3">{joined}</td>
                            <td className="px-3 py-3"><span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">Active</span></td>
                            <td className="px-5 py-3 font-semibold tabular-nums text-success">{money(user.rewardCents ?? REFERRAL_SIGNUP_BONUS_CENTS)}</td>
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
      </div>
    </Shell>
  );
}

function CopyRow({ value, onCopy }: { value: string; onCopy: () => void }) {
  return (
    <div className="mt-2 flex h-12 min-w-0 items-center gap-2 rounded-xl border border-line bg-brand-mist pr-1.5 pl-3">
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{value}</span>
      <button type="button" onClick={onCopy} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-brand hover:bg-brand-soft" aria-label="Copy">
        <Copy className="size-4" />
      </button>
    </div>
  );
}

function Milestone({ done, title, text, badge }: { done?: boolean; title: string; text: string; badge: string }) {
  return (
    <li className="flex items-center justify-between rounded-2xl border border-line p-3">
      <div className="flex items-center gap-3">
        {done ? <Check className="size-4 text-success" /> : <Clock className="size-4 text-slate" />}
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-slate">{text}</p>
        </div>
      </div>
      <span
        className={
          done
            ? "inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success"
            : "inline-flex items-center gap-1 rounded-full bg-paper px-2 py-1 text-xs font-semibold text-slate"
        }
      >
        {done ? <Check className="size-3" /> : null} {badge}
      </span>
    </li>
  );
}

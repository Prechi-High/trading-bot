import { createFileRoute } from "@tanstack/react-router";
import { Check, Clock, Copy, Gift, Link2, Lock, Target, Users } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/referral")({
  component: ReferralPage,
});

const USERS = [
  { initials: "MK", name: "Michael K.", joined: "Nov 27, 2026", reward: "$50.00" },
  { initials: "ES", name: "Esther S.", joined: "Nov 26, 2026", reward: "$50.00" },
  { initials: "JT", name: "James T.", joined: "Nov 24, 2026", reward: "$50.00" },
  { initials: "AO", name: "Amina O.", joined: "Nov 22, 2026", reward: "$50.00" },
];

function ReferralPage() {
  const code = useDesk((s) => s.profile.code);
  const link = `https://tradebot.app/ref/${code}`;

  function copy(value: string, label: string) {
    void navigator.clipboard.writeText(value).then(
      () => toast.success(`${label} copied`),
      () => toast.error("Couldn’t copy"),
    );
  }

  return (
    <Shell>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Referral Hub</h1>
      <p className="mt-1 text-sm text-slate">Invite friends, grow your network, and earn rewarding bonuses.</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.3fr_1fr_0.8fr]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6a4ff5] to-[#3a22c4] p-6 text-surface">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Users className="size-3.5" /> Refer & Earn
          </span>
          <h2 className="mt-4 text-3xl font-semibold">Grow Together, Earn More</h2>
          <p className="mt-2 max-w-sm text-sm text-white/80">
            Invite friends to TradeBot and unlock bigger rewards as your referral network grows.
          </p>
          <div className="mt-6 flex gap-3">
            {["AJ", "MK", "ES"].map((item) => (
              <span key={item} className="flex size-14 items-center justify-center rounded-2xl bg-white/15 text-sm font-semibold">
                {item}
              </span>
            ))}
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Link2 className="size-4 text-brand" /> Your Referral Link</h2>
          <p className="text-sm text-slate">Share this link with friends to join TradeBot.</p>
          <CopyRow value={link} onCopy={() => copy(link, "Link")} />
          <h3 className="mt-4 flex items-center gap-2 text-sm font-semibold"><Gift className="size-4 text-brand" /> Your Referral Code</h3>
          <CopyRow value={code} onCopy={() => copy(code, "Code")} />
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <p className="flex items-center gap-2 text-sm text-slate"><Users className="size-4 text-brand" /> Total Referrals</p>
          <p className="mt-2 flex items-center gap-3 text-4xl font-semibold">
            7 <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">↑ +3 this week</span>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-slate">Rewards Earned</p>
              <p className="text-lg font-semibold">$350.00</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-slate"><Clock className="size-3" /> Pending Rewards</p>
              <p className="text-lg font-semibold">$100.00</p>
            </div>
          </div>
        </article>
      </div>

      <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Target className="size-5 text-brand" /> Referral Milestone</h2>
            <span className="text-sm font-semibold text-brand">View All Milestones →</span>
          </div>
          <p className="text-sm text-slate">Reach referral targets and claim your rewards.</p>
          <ul className="mt-4 space-y-3">
            <Milestone done title="3 Referrals" text="Get a $50 bonus" badge="Claimed" />
            <Milestone done title="5 Referrals" text="Get a $100 bonus" badge="Claimed" />
            <li className="rounded-2xl border border-line p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">10 Referrals</p>
                  <p className="text-sm text-slate">Get a $250 bonus</p>
                </div>
                <span className="text-sm font-medium text-brand">7 of 10</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-brand-soft"><div className="h-full w-[70%] rounded-full bg-brand" /></div>
            </li>
            <li className="flex items-center justify-between rounded-2xl bg-paper p-3 text-slate">
              <div>
                <p className="font-semibold">20 Referrals</p>
                <p className="text-sm">Get a $500 bonus</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-1 text-xs font-semibold"><Lock className="size-3" /> Locked</span>
            </li>
          </ul>
        </article>
        <div className="space-y-4">
          <article className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Gift className="size-7" /></span>
              <div>
                <p className="text-sm text-slate">Next Reward</p>
                <p className="text-2xl font-semibold">$250 Bonus</p>
                <p className="text-sm text-slate">Reach 10 referrals to unlock.</p>
              </div>
            </div>
            <div className="rounded-2xl bg-brand-mist px-3 py-2 sm:min-w-36">
              <p className="text-sm font-medium">7 of 10 referrals</p>
              <div className="mt-2 h-1.5 rounded-full bg-white"><div className="h-full w-[70%] rounded-full bg-brand" /></div>
            </div>
          </article>
          <article className="overflow-hidden rounded-3xl border border-line bg-surface">
            <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-5">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold"><Users className="size-5 text-brand" /> Referred Users</h2>
                <p className="text-sm text-slate">People who joined using your referral link.</p>
              </div>
              <span className="text-sm font-semibold text-brand">View All →</span>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="text-slate">
                  <tr>
                    <th className="px-5 py-2 font-medium">User</th>
                    <th className="px-3 py-2 font-medium">Joined On</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Reward</th>
                  </tr>
                </thead>
                <tbody>
                  {USERS.map((user) => (
                    <tr key={user.initials} className="border-t border-line">
                      <td className="px-5 py-3">
                        <span className="mr-2 inline-flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{user.initials}</span>
                        {user.name}
                      </td>
                      <td className="px-3 py-3">{user.joined}</td>
                      <td className="px-3 py-3"><span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">Active</span></td>
                      <td className="px-5 py-3 font-semibold text-success">{user.reward}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </div>
    </Shell>
  );
}

function CopyRow({ value, onCopy }: { value: string; onCopy: () => void }) {
  return (
    <div className="mt-2 flex h-11 min-w-0 items-center gap-2 rounded-xl border border-line bg-brand-mist px-3">
      <span className="min-w-0 flex-1 truncate text-sm">{value}</span>
      <button type="button" onClick={onCopy} className="ml-auto text-brand" aria-label="Copy">
        <Copy className="size-4" />
      </button>
    </div>
  );
}

function Milestone({ title, text, badge }: { done?: boolean; title: string; text: string; badge: string }) {
  return (
    <li className="flex items-center justify-between rounded-2xl border border-line p-3">
      <div className="flex items-center gap-3">
        <Check className="size-4 text-success" />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-slate">{text}</p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">
        <Check className="size-3" /> {badge}
      </span>
    </li>
  );
}

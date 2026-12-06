export type LevelId = number;

export type GlobalEarningSchedule = {
  enabled: boolean;
  frequency: "daily" | "every_n_days" | "weekly";
  intervalDays?: number;
  weekday?: number;
  payoutTimeWAT: string;
};

export type EarningSchedule = {
  mode: "once_daily" | "times_per_day" | "unlimited";
  payoutTimeWAT?: string;
  payoutTimesWAT?: string[];
  intervalMinutes?: number;
};

export type DailyCheckInReward = {
  day: number;
  amountCents: number;
};

export type DailyCheckInConfig = {
  enabled: boolean;
  days: DailyCheckInReward[];
};

export const DEFAULT_DAILY_CHECK_IN: DailyCheckInConfig = {
  enabled: true,
  days: Array.from({ length: 7 }, (_, index) => ({ day: index + 1, amountCents: 50 })),
};

export type Level = {
  id: LevelId;
  name: string;
  tier?: string;
  minCents: number;
  maxCents: number | null;
  /** Daily rate in basis points. 50 = 0.50%, 250 = 2.50%. */
  rateBps: number;
  durationDays: number;
  bonusGiftCents?: number;
  earningSchedule?: EarningSchedule;
  useGlobalEarningSchedule?: boolean;
  status?: "Active" | "Inactive";
};

export const DEFAULT_LEVELS: Level[] = [
  { id: 0, name: "Level 0 · Starter Bonus Plan", tier: "Starter", minCents: 0, maxCents: 1000, rateBps: 250, durationDays: 7, bonusGiftCents: 1000, earningSchedule: { mode: "once_daily", payoutTimeWAT: "13:00" }, status: "Active" },
  { id: 1, name: "Level 1 · Growth Plan", tier: "Silver", minCents: 2000, maxCents: 10000, rateBps: 320, durationDays: 30, earningSchedule: { mode: "once_daily", payoutTimeWAT: "13:00" }, status: "Active" },
  { id: 2, name: "Level 2 · Pro Plan", tier: "Gold", minCents: 10000, maxCents: 30000, rateBps: 420, durationDays: 30, status: "Active" },
  { id: 3, name: "Level 3 · Elite Plan", tier: "VIP", minCents: 30000, maxCents: 100000, rateBps: 550, durationDays: 30, status: "Active" },
  { id: 4, name: "Level 4 · High-Yield Plan", tier: "Elite", minCents: 100000, maxCents: 400000, rateBps: 680, durationDays: 30, status: "Active" },
  { id: 5, name: "Level 5 · Diamond Unlimited", tier: "Platinum", minCents: 400000, maxCents: null, rateBps: 850, durationDays: 30, status: "Active" },
];

export const LEVELS: Level[] = DEFAULT_LEVELS;

export const MIN_WITHDRAW_CENTS = 1000;

export type LedgerKind = "deposit" | "income" | "referral" | "withdrawal" | "activation";

export type LedgerEntry = {
  id: string;
  kind: LedgerKind;
  amountCents: number;
  status: "completed" | "pending" | "rejected";
  source: string;
  createdAt: string;
};

export type Cycle = {
  id: string;
  level: LevelId;
  amountCents: number;
  rateBps: number;
  startedAt: string;
  endsAt: string;
  daysLeft: number;
  status: "active" | "expired";
  earningSchedule?: EarningSchedule;
};

export type Referral = {
  id: string;
  name: string;
  email?: string;
  joinedAt?: string;
  rewardCents?: number;
  status: "active" | "pending_deposit";
  depositCents?: number;
  activatedLevelCents?: number;
  activatedLevelName?: string;
};

export type ReferralMilestone = {
  id: string;
  count: number;
  title: string;
  rewardType: "fixed" | "percentage";
  value: number;
  status: "active" | "inactive";
  /** For percentage rewards: what the percent is calculated from. */
  percentBasis?: "user_deposit";
  /** When the per-referral reward is paid. */
  rewardTiming?: "first_deposit" | "every_deposit";
};

export const DEFAULT_REFERRAL_MILESTONES: ReferralMilestone[] = [
  { id: "milestone_1", count: 1, title: "Starter Network", rewardType: "fixed", value: 10, status: "active", percentBasis: "user_deposit", rewardTiming: "first_deposit" },
  { id: "milestone_3", count: 3, title: "Growth Builder", rewardType: "fixed", value: 25, status: "active" },
  { id: "milestone_5", count: 5, title: "Partner Tier", rewardType: "fixed", value: 50, status: "active" },
  { id: "milestone_10", count: 10, title: "VIP Ambassador", rewardType: "fixed", value: 120, status: "active" },
];

export function formatReferralValue(rewardType: "fixed" | "percentage", value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (rewardType === "percentage") {
    const formatted = Number.isInteger(safe) ? String(safe) : safe.toFixed(1).replace(/\.0$/, "");
    return `${formatted}%`;
  }
  const formatted = Number.isInteger(safe)
    ? safe.toLocaleString("en-US")
    : safe.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${formatted}`;
}

export function formatReferralRewardLabel(rewardType: "fixed" | "percentage", value: number): string {
  const base = formatReferralValue(rewardType, value);
  return rewardType === "percentage" ? `${base} of Activated Level` : `${base} Fixed`;
}

export function computeMilestoneRewardCents(
  milestone: ReferralMilestone,
  activeReferrals: Referral[],
  fallbackLevelCents = 0,
): number {
  if (milestone.rewardType === "fixed") {
    return Math.max(0, Math.round((Number(milestone.value) || 0) * 100));
  }
  const qualifying = activeReferrals.slice(0, Math.max(1, milestone.count));
  const recordedBasisCents = qualifying.reduce(
    (sum, ref) => sum + Math.max(0, ref.activatedLevelCents ?? ref.depositCents ?? 0),
    0,
  );
  const basisCents =
    recordedBasisCents > 0
      ? recordedBasisCents
      : Math.max(0, fallbackLevelCents) * Math.max(1, qualifying.length || milestone.count);
  return Math.max(0, Math.round((basisCents * (Number(milestone.value) || 0)) / 100));
}

export function money(cents: number) {
  const negative = cents < 0;
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = String(abs % 100).padStart(2, "0");
  return `${negative ? "−" : ""}$${whole}.${frac}`;
}

export function signedMoney(cents: number) {
  if (cents < 0) return money(cents);
  return `+${money(cents)}`;
}

export function compactMoney(cents: number) {
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

export function rateLabel(bps: number) {
  return `${(bps / 100).toFixed(2)}%`;
}

export function rangeLabel(level: Level) {
  if (level.id === 0) {
    const gift = level.bonusGiftCents != null ? ` ($${(level.bonusGiftCents / 100).toFixed(0)} Gift)` : "";
    return `$0 – ${compactMoney(level.maxCents ?? 1000)}${gift}`;
  }
  if (level.maxCents == null) return `${compactMoney(level.minCents)}+ (Unlimited)`;
  return `${compactMoney(level.minCents)} – ${compactMoney(level.maxCents)}`;
}

export function dailyIncome(amountCents: number, rateBps: number) {
  return Math.round((amountCents * rateBps) / 10000);
}

export function levelById(id: number, customLevels?: Level[]) {
  const list = customLevels && customLevels.length > 0 ? customLevels : LEVELS;
  return list.find((level) => level.id === id) ?? list[0] ?? DEFAULT_LEVELS[0];
}

export function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function utcCountdown(now = new Date()) {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const diff = Math.max(0, next - now.getTime());
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}


export type WithdrawalGateMode = "minimum_level" | "next_level";

export type WithdrawalNetwork = {
  id: string;
  name: string;
  addressPattern: string;
  enabled: boolean;
};

export type WithdrawalSettings = {
  minWithdrawCents: number;
  gateMode: WithdrawalGateMode;
  minimumLevel: number;
  networks: WithdrawalNetwork[];
};


export type BonusAmountBasis = "total_deposit" | "withdrawal_amount" | "current_balance" | "total_trading";

export type BonusTaskConfig = {
  enabled: boolean;
  /** Levels (0-5) for which the bonus task appears during withdrawal. Empty = none. */
  levels: number[];
  name: string;
  amountType: "fixed" | "percentage";
  fixedCents: number;
  percent: number;
  percentBasis: BonusAmountBasis;
  /** Reward can be a multiplier (e.g. 4x) or a fixed amount. */
  rewardType: "multiplier" | "fixed";
  rewardMultiplier: number;
  rewardBasis: BonusAmountBasis;
  rewardFixedCents: number;
};

export const DEFAULT_BONUS_TASK: BonusTaskConfig = {
  enabled: false,
  levels: [1, 2, 3],
  name: "Withdrawal Bonus Task",
  amountType: "percentage",
  fixedCents: 5000,
  percent: 50,
  percentBasis: "total_deposit",
  rewardType: "multiplier",
  rewardMultiplier: 4,
  rewardBasis: "withdrawal_amount",
  rewardFixedCents: 0,
};

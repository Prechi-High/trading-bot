export type LevelId = 0 | 1 | 2 | 3 | 4 | 5;

export type Level = {
  id: LevelId;
  name: string;
  minCents: number;
  maxCents: number | null;
  /** Daily rate in basis points. 50 = 0.50%. */
  rateBps: number;
  durationDays: number;
};

export const LEVELS: Level[] = [
  { id: 0, name: "Starter Plan", minCents: 5000, maxCents: 49900, rateBps: 248, durationDays: 30 },
  { id: 1, name: "Growth Plan", minCents: 50000, maxCents: 199900, rateBps: 320, durationDays: 30 },
  { id: 2, name: "Pro Plan", minCents: 200000, maxCents: 499900, rateBps: 420, durationDays: 30 },
  { id: 3, name: "Elite Plan", minCents: 500000, maxCents: null, rateBps: 500, durationDays: 30 },
];

export const MIN_WITHDRAW_CENTS = 1000;
export const REFERRAL_GOAL = 5;
export const REFERRAL_REWARD_CENTS = 2500;

export type LedgerKind = "deposit" | "income" | "referral" | "withdrawal" | "activation";

export type LedgerEntry = {
  id: string;
  kind: LedgerKind;
  amountCents: number;
  status: "completed";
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
};

export type Referral = {
  id: string;
  name: string;
  status: "active";
};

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
  if (level.maxCents == null) return `${compactMoney(level.minCents)}+`;
  return `${compactMoney(level.minCents)} – ${compactMoney(level.maxCents)}`;
}

export function dailyIncome(amountCents: number, rateBps: number) {
  return Math.round((amountCents * rateBps) / 10000);
}

export function levelById(id: number) {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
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

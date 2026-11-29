import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  LEVELS,
  MIN_WITHDRAW_CENTS,
  REFERRAL_GOAL,
  REFERRAL_REWARD_CENTS,
  addDays,
  dailyIncome,
  levelById,
  uid,
  type Cycle,
  type LedgerEntry,
  type LedgerKind,
  type LevelId,
  type Referral,
} from "./model";

export type Profile = {
  name: string;
  email: string;
  code: string;
};

type DeskData = {
  profile: Profile;
  withdrawableCents: number;
  tradingCents: number;
  unlockedThrough: LevelId;
  cycle: Cycle | null;
  ledger: LedgerEntry[];
  referrals: Referral[];
  milestoneClaimed: boolean;
  accrualCents: number;
  depositTaskCents: number;
};

type DeskState = DeskData & {
  hydrated: boolean;
  accrualAt: number;
  setHydrated: (value: boolean) => void;
  tickAccrual: () => void;
  activate: (level: LevelId, amountCents: number) => { ok: true } | { ok: false; error: string };
  creditDay: () => { ok: true; income: number; expired: boolean } | { ok: false; error: string };
  endCycle: () => { ok: true } | { ok: false; error: string };
  addFunds: (amountCents: number) => { ok: true } | { ok: false; error: string };
  withdraw: (amountCents: number) => { ok: true } | { ok: false; error: string };
  addReferral: () => void;
  claimMilestone: () => { ok: true } | { ok: false; error: string };
  resetDemo: () => void;
};

const GUEST_NAMES = ["Noah Adeyemi", "Elena Voss", "Chris Dalton", "Amira Hassan", "Leo Park"];

function row(
  kind: LedgerKind,
  amountCents: number,
  source: string,
  daysAgo: number,
  hour: number,
  minute: number,
): LedgerEntry {
  const created = new Date();
  created.setDate(created.getDate() - daysAgo);
  created.setHours(hour, minute, 0, 0);
  return {
    id: `led_${kind}_${daysAgo}_${hour}`,
    kind,
    amountCents,
    status: "completed",
    source,
    createdAt: created.toISOString(),
  };
}

function seed(): DeskData {
  const started = new Date();
  started.setDate(started.getDate() - 1);
  const cycle: Cycle = {
    id: "cyc_seed",
    level: 0,
    amountCents: 45000,
    rateBps: 248,
    startedAt: started.toISOString(),
    endsAt: addDays(started, 7).toISOString(),
    daysLeft: 7,
    status: "active",
  };
  return {
    profile: { name: "Alex Johnson", email: "alex.johnson@email.com", code: "ALEX784" },
    withdrawableCents: 35280,
    tradingCents: 124000,
    unlockedThrough: 2,
    cycle,
    accrualCents: 96,
    depositTaskCents: 32000,
    ledger: [
      row("income", 2480, "Auto trade earnings (daily)", 0, 10, 24),
      row("referral", 1000, "Referral activity", 0, 9, 17),
      row("deposit", 50000, "Play funds added", 1, 16, 36),
      row("withdrawal", -20000, "Simulated withdrawal", 1, 12, 40),
      row("income", 2480, "Auto trade earnings (daily)", 1, 8, 15),
      row("withdrawal", -15000, "Simulated withdrawal", 2, 19, 22),
      row("income", 2480, "Auto trade earnings (daily)", 2, 9, 3),
    ],
    referrals: [
      { id: "ref_a", name: "Mina Okafor", status: "active" },
      { id: "ref_b", name: "Jonas Hale", status: "active" },
      { id: "ref_c", name: "Priya Shah", status: "active" },
    ],
    milestoneClaimed: false,
  };
}

function pushLedger(
  ledger: LedgerEntry[],
  entry: { kind: LedgerKind; amountCents: number; source: string },
): LedgerEntry[] {
  return [
    {
      id: uid("led"),
      createdAt: new Date().toISOString(),
      status: "completed",
      ...entry,
    },
    ...ledger,
  ];
}

export const useDesk = create<DeskState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      accrualAt: 0,
      ...seed(),
      setHydrated: (value) => set({ hydrated: value }),
      tickAccrual: () => {
        const now = Date.now();
        const state = get();
        if (!state.accrualAt) {
          set({ accrualAt: now });
          return;
        }
        const cycle = state.cycle;
        if (!cycle || cycle.status !== "active") {
          set({ accrualAt: now });
          return;
        }
        const elapsed = now - state.accrualAt;
        if (elapsed < 2000) return;
        const steps = Math.min(3, Math.floor(elapsed / 2000));
        const cap = dailyIncome(cycle.amountCents, cycle.rateBps);
        set({
          accrualCents: Math.min(cap, state.accrualCents + steps),
          accrualAt: now,
        });
      },
      activate: (levelId, amountCents) => {
        const state = get();
        const level = levelById(levelId);
        if (level.id > state.unlockedThrough) {
          return { ok: false, error: "Finish the previous level to unlock this one." };
        }
        if (!Number.isFinite(amountCents) || amountCents <= 0) {
          return { ok: false, error: "Enter an amount." };
        }
        if (amountCents < level.minCents || (level.maxCents != null && amountCents > level.maxCents)) {
          return { ok: false, error: "Amount is outside this plan range." };
        }
        if (amountCents > state.tradingCents) {
          return { ok: false, error: "Trading balance does not cover this amount." };
        }
        const started = new Date();
        const cycle: Cycle = {
          id: uid("cyc"),
          level: level.id,
          amountCents,
          rateBps: level.rateBps,
          startedAt: started.toISOString(),
          endsAt: addDays(started, level.durationDays).toISOString(),
          daysLeft: level.durationDays,
          status: "active",
        };
        set({
          cycle,
          accrualCents: 0,
          accrualAt: Date.now(),
          ledger: pushLedger(state.ledger, {
            kind: "activation",
            amountCents,
            source: `${level.name} started`,
          }),
        });
        return { ok: true };
      },
      creditDay: () => {
        const state = get();
        const cycle = state.cycle;
        if (!cycle || cycle.status !== "active") return { ok: false, error: "No cycle is running." };
        const income = dailyIncome(cycle.amountCents, cycle.rateBps);
        const daysLeft = cycle.daysLeft - 1;
        const expired = daysLeft <= 0;
        const unlocked = (
          expired ? Math.min(5, Math.max(state.unlockedThrough, cycle.level + 1)) : state.unlockedThrough
        ) as LevelId;
        set({
          withdrawableCents: state.withdrawableCents + income,
          accrualCents: 0,
          accrualAt: Date.now(),
          unlockedThrough: unlocked,
          cycle: expired ? { ...cycle, status: "expired", daysLeft: 0 } : { ...cycle, daysLeft },
          ledger: pushLedger(state.ledger, {
            kind: "income",
            amountCents: income,
            source: `${levelById(cycle.level).name} cycle`,
          }),
        });
        return { ok: true, income, expired };
      },
      endCycle: () => {
        const state = get();
        const cycle = state.cycle;
        if (!cycle || cycle.status !== "active") return { ok: false, error: "No cycle is running." };
        const unlocked = Math.min(5, Math.max(state.unlockedThrough, cycle.level + 1)) as LevelId;
        set({
          cycle: { ...cycle, status: "expired", daysLeft: 0 },
          accrualCents: 0,
          unlockedThrough: unlocked,
        });
        return { ok: true };
      },
      addFunds: (amountCents) => {
        if (!Number.isFinite(amountCents) || amountCents < 1000) {
          return { ok: false, error: "Minimum top-up is $10.00." };
        }
        if (amountCents > 5_000_000) return { ok: false, error: "Maximum demo top-up is $50,000." };
        const state = get();
        const task = Math.min(50000, state.depositTaskCents + amountCents);
        set({
          tradingCents: state.tradingCents + amountCents,
          depositTaskCents: task,
          ledger: pushLedger(state.ledger, {
            kind: "deposit",
            amountCents,
            source: "Demo funds",
          }),
        });
        return { ok: true };
      },
      withdraw: (amountCents) => {
        const state = get();
        if (!state.cycle) return { ok: false, error: "Activate a trading cycle first." };
        if (!Number.isFinite(amountCents) || amountCents < MIN_WITHDRAW_CENTS) {
          return { ok: false, error: "Minimum withdrawal is $10.00." };
        }
        if (amountCents > state.withdrawableCents) {
          return { ok: false, error: "Amount is above the withdrawable balance." };
        }
        set({
          withdrawableCents: state.withdrawableCents - amountCents,
          ledger: pushLedger(state.ledger, {
            kind: "withdrawal",
            amountCents: -amountCents,
            source: "Simulated withdrawal",
          }),
        });
        return { ok: true };
      },
      addReferral: () => {
        const state = get();
        const name = GUEST_NAMES[state.referrals.length % GUEST_NAMES.length] ?? "Guest";
        const referral: Referral = { id: uid("ref"), name, status: "active" };
        set({ referrals: [...state.referrals, referral] });
      },
      claimMilestone: () => {
        const state = get();
        if (state.milestoneClaimed) return { ok: false, error: "Already claimed." };
        if (state.referrals.length < REFERRAL_GOAL) return { ok: false, error: "Milestone is not reached." };
        set({
          milestoneClaimed: true,
          withdrawableCents: state.withdrawableCents + REFERRAL_REWARD_CENTS,
          ledger: pushLedger(state.ledger, {
            kind: "referral",
            amountCents: REFERRAL_REWARD_CENTS,
            source: "Referral milestone",
          }),
        });
        return { ok: true };
      },
      resetDemo: () => set({ ...seed(), hydrated: true, accrualAt: Date.now() }),
    }),
    {
      name: "tradebot-desk-v2",
      skipHydration: true,
      partialize: (state) => ({
        profile: state.profile,
        withdrawableCents: state.withdrawableCents,
        tradingCents: state.tradingCents,
        unlockedThrough: state.unlockedThrough,
        cycle: state.cycle,
        ledger: state.ledger,
        referrals: state.referrals,
        milestoneClaimed: state.milestoneClaimed,
        accrualCents: state.accrualCents,
        depositTaskCents: state.depositTaskCents,
      }),
    },
  ),
);

export function planAvailability(levelId: LevelId, cycle: Cycle | null, unlockedThrough: number) {
  if (cycle?.status === "active" && cycle.level === levelId) return "active" as const;
  if (levelId > unlockedThrough) return "locked" as const;
  return "available" as const;
}

export { LEVELS };

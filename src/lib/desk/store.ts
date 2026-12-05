import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_LEVELS,
  DEFAULT_REFERRAL_MILESTONES,
  LEVELS,
  addDays,
  computeMilestoneRewardCents,
  dailyIncome,
  levelById,
  uid,
  type Cycle,
  type LedgerEntry,
  type LedgerKind,
  type Level,
  type LevelId,
  type Referral,
  type ReferralMilestone,
} from "./model";
import { clearAccountSession } from "@/lib/tradebot/accounts";
import {
  claimCyclePayoutFn,
  loadDeskStateFn,
  loadPublicLevelsFn,
  saveDeskStateFn,
  submitWithdrawalFn,
} from "@/lib/tradebot/storage";

export type Profile = {
  name: string;
  email: string;
  code: string;
};

export type ReferralConfig = {
  rewardType: "fixed" | "percentage";
  rewardValue: number;
  milestones: ReferralMilestone[];
};

export type DeskData = {
  profile: Profile;
  withdrawableCents: number;
  tradingCents: number;
  unlockedThrough: LevelId;
  cycle: Cycle | null;
  ledger: LedgerEntry[];
  referrals: Referral[];
  milestoneClaimed: boolean;
  claimedMilestoneIds: string[];
  bonusTradeClaimed?: boolean;
  pendingBonusTask?: { withdrawalCents: number; payCents: number; rewardCents: number; createdAt: string } | null;
  withdrawalReceipts?: Record<string, { dataUrl: string; name: string }>;
  assignedWithdrawalTasks?: Array<{
    id: string;
    withdrawalId?: string;
    name: string;
    amountType: "fixed" | "percentage";
    fixedCents: number;
    percent: number;
    percentBasis: string;
    rewardMultiplier: number;
    rewardBasis: string;
    status: "pending" | "paid";
    createdAt: string;
  }>;
  accrualCents: number;
  depositTaskCents: number;
  completedTaskIds: string[];
  checkedInDate: string | null;
  joinedAt: string;
  status: "Active" | "Inactive" | "Blocked";
  vipOverride?: string;
  debugEarningEnabled?: boolean;
  debugEarningIntervalSeconds?: number;
  referralConfig: ReferralConfig;
};

type DeskState = DeskData & {
  hydrated: boolean;
  accrualAt: number;
  levels: Level[];
  setLevels: (levels: Level[]) => void;
  loadLevels: () => Promise<void>;
  setHydrated: (value: boolean) => void;
  applyServerDesk: (deskJson: string) => void;
  hydrateFromServer: (ownerKey?: string | null) => Promise<void>;
  switchAccount: (account: { name: string; email: string; deskJson?: string }) => Promise<void>;
  logout: () => void;
  tickAccrual: () => void;
  claimBonusTrade: () => { ok: true; amountCents: number } | { ok: false; error: string };
  activate: (level: LevelId, amountCents: number) => { ok: true } | { ok: false; error: string };
  claimScheduledEarning: () => Promise<{ ok: true; income: number; expired: boolean; daysLeft: number; withdrawableCents?: number } | { ok: false; error: string }>;
  creditDay: () => { ok: true; income: number; expired: boolean } | { ok: false; error: string };
  endCycle: () => { ok: true } | { ok: false; error: string };
  addFunds: (amountCents: number, source?: string) => { ok: true } | { ok: false; error: string };
  withdraw: (amountCents: number, address: string, networkId: string) => Promise<{ ok: true; id: string; amountCents: number } | { ok: false; error: string }>;
  claimMilestone: (milestoneId?: string) => { ok: true; amountCents: number; title: string } | { ok: false; error: string };
  claimTask: (taskId: string, rewardCents: number, source: string) => { ok: true } | { ok: false; error: string };
  checkIn: () => { ok: true } | { ok: false; error: string };
};

export function emptyDeskData(name = "", email = ""): DeskData {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  const base = (cleanName.split(" ")[0] || "TRD").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || "TRD";
  return {
    profile: {
      name: cleanName,
      email: cleanEmail,
      code: cleanEmail ? `${base}${Math.floor(1000 + Math.random() * 9000)}` : "",
    },
    withdrawableCents: 0,
    tradingCents: 0,
    unlockedThrough: 0,
    cycle: null,
    ledger: [],
    referrals: [],
    milestoneClaimed: false,
    claimedMilestoneIds: [],
    bonusTradeClaimed: false,
    accrualCents: 0,
    depositTaskCents: 0,
    completedTaskIds: [],
    checkedInDate: null,
    joinedAt: new Date().toISOString(),
    status: "Active",
    referralConfig: {
      rewardType: "fixed",
      rewardValue: 10,
      milestones: DEFAULT_REFERRAL_MILESTONES,
    },
  };
}

function normalizeDeskData(parsed: Partial<DeskData>, fallbackName = "", fallbackEmail = ""): DeskData {
  const base = emptyDeskData(
    parsed.profile?.name ?? fallbackName,
    parsed.profile?.email ?? fallbackEmail,
  );
  return {
    ...base,
    ...parsed,
    profile: {
      name: parsed.profile?.name ?? base.profile.name,
      email: (parsed.profile?.email ?? base.profile.email).toLowerCase(),
      code: parsed.profile?.code || base.profile.code,
    },
    withdrawableCents: typeof parsed.withdrawableCents === "number" ? parsed.withdrawableCents : 0,
    tradingCents: typeof parsed.tradingCents === "number" ? parsed.tradingCents : 0,
    unlockedThrough: (typeof parsed.unlockedThrough === "number" ? parsed.unlockedThrough : 0) as LevelId,
    cycle: parsed.cycle ?? null,
    ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
    referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
    milestoneClaimed: Boolean(parsed.milestoneClaimed),
    claimedMilestoneIds: Array.isArray(parsed.claimedMilestoneIds) ? parsed.claimedMilestoneIds : [],
    bonusTradeClaimed: Boolean(parsed.bonusTradeClaimed),
    accrualCents: typeof parsed.accrualCents === "number" ? parsed.accrualCents : 0,
    depositTaskCents: typeof parsed.depositTaskCents === "number" ? parsed.depositTaskCents : 0,
    completedTaskIds: Array.isArray(parsed.completedTaskIds) ? parsed.completedTaskIds : [],
    checkedInDate: parsed.checkedInDate ?? null,
    joinedAt: parsed.joinedAt || base.joinedAt,
    status: parsed.status ?? "Active",
    vipOverride: parsed.vipOverride,
    debugEarningEnabled: Boolean(parsed.debugEarningEnabled),
    debugEarningIntervalSeconds:
      typeof parsed.debugEarningIntervalSeconds === "number"
        ? Math.max(1, Math.floor(parsed.debugEarningIntervalSeconds))
        : 86400,
    referralConfig: parsed.referralConfig ?? base.referralConfig,
  };
}

function pushLedger(
  ledger: LedgerEntry[],
  entry: { kind: LedgerKind; amountCents: number; source: string; status?: LedgerEntry["status"] },
): LedgerEntry[] {
  return [
    {
      id: uid("led"),
      createdAt: new Date().toISOString(),
      status: entry.status ?? "completed",
      kind: entry.kind,
      amountCents: entry.amountCents,
      source: entry.source,
    },
    ...ledger,
  ];
}

function snapshotDeskData(state: DeskData): DeskData {
  return {
    profile: state.profile,
    withdrawableCents: state.withdrawableCents,
    tradingCents: state.tradingCents,
    unlockedThrough: state.unlockedThrough,
    cycle: state.cycle,
    ledger: state.ledger,
    referrals: state.referrals,
    milestoneClaimed: state.milestoneClaimed,
    claimedMilestoneIds: state.claimedMilestoneIds,
    bonusTradeClaimed: state.bonusTradeClaimed,
    accrualCents: state.accrualCents,
    depositTaskCents: state.depositTaskCents,
    completedTaskIds: state.completedTaskIds,
    checkedInDate: state.checkedInDate,
    joinedAt: state.joinedAt,
    status: state.status,
    vipOverride: state.vipOverride,
    debugEarningEnabled: state.debugEarningEnabled,
    debugEarningIntervalSeconds: state.debugEarningIntervalSeconds,
    referralConfig: state.referralConfig,
  };
}

let syncChain: Promise<unknown> = Promise.resolve();
function syncDeskNow(get: () => DeskState, ownerOverride?: string) {
  if (typeof window === "undefined") return;
  const state = get();
  const ownerKey = (ownerOverride || state.profile.email || "").trim().toLowerCase();
  if (!ownerKey) return;
  const json = JSON.stringify(snapshotDeskData(state));
  syncChain = syncChain
    .then(() =>
      saveDeskStateFn({
        data: {
          ownerKey,
          json,
        },
      }),
    )
    .catch(() => {
      /* keep local state if DB is temporarily unreachable */
    });
}

export const useDesk = create<DeskState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      accrualAt: 0,
      levels: DEFAULT_LEVELS,
      ...emptyDeskData(),
      setLevels: (levels) => set({ levels }),
      loadLevels: async () => {
        try {
          const res = await loadPublicLevelsFn();
          if (res.levelsJson) {
            const parsed = JSON.parse(res.levelsJson) as Level[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              set({ levels: parsed });
            }
          }
          if (res.referralConfigJson) {
            const parsedCfg = JSON.parse(res.referralConfigJson) as ReferralConfig;
            if (parsedCfg && Array.isArray(parsedCfg.milestones)) {
              set({ referralConfig: parsedCfg });
            }
          }
        } catch {
          /* keep default levels if request fails */
        }
      },
      setHydrated: (value) => set({ hydrated: value }),
      applyServerDesk: (deskJson) => {
        try {
          const parsed = JSON.parse(deskJson) as Partial<DeskData>;
          const normalized = normalizeDeskData(parsed);
          set({
            ...normalized,
            referralConfig: get().referralConfig,
            hydrated: true,
            accrualAt: Date.now(),
          });
          void get().loadLevels();
        } catch {
          set({ hydrated: true });
        }
      },
      hydrateFromServer: async (ownerKey) => {
        const key = (ownerKey ?? "").trim().toLowerCase();
        if (!key) {
          await get().loadLevels();
          set({
            ...emptyDeskData(),
            referralConfig: get().referralConfig,
            hydrated: true,
            accrualAt: Date.now(),
          });
          return;
        }
        try {
          const [res] = await Promise.all([
            loadDeskStateFn({ data: { ownerKey: key } }),
            get().loadLevels(),
          ]);
          if (res.json) {
            const parsed = JSON.parse(res.json) as Partial<DeskData>;
            const normalized = normalizeDeskData(parsed, "", key);
            set({
              ...normalized,
              referralConfig: get().referralConfig,
              hydrated: true,
            });
          } else {
            set({ hydrated: true });
          }
        } catch {
          set({ hydrated: true });
        }
      },
      switchAccount: async ({ name, email, deskJson }) => {
        const cleanEmail = email.trim().toLowerCase();
        const cleanName = name.trim() || "Trader";
        await get().loadLevels();
        if (deskJson) {
          try {
            const parsed = JSON.parse(deskJson) as Partial<DeskData>;
            const normalized = normalizeDeskData(parsed, cleanName, cleanEmail);
            set({
              ...normalized,
              referralConfig: get().referralConfig,
              hydrated: true,
              accrualAt: Date.now(),
            });
            return;
          } catch {
            /* fall through */
          }
        }
        try {
          const res = await loadDeskStateFn({ data: { ownerKey: cleanEmail } });
          if (res.json) {
            const parsed = JSON.parse(res.json) as Partial<DeskData>;
            const normalized = normalizeDeskData(parsed, cleanName, cleanEmail);
            set({
              ...normalized,
              referralConfig: get().referralConfig,
              hydrated: true,
              accrualAt: Date.now(),
            });
            return;
          }
        } catch {
          /* continue with clean empty desk */
        }
        const fresh = emptyDeskData(cleanName, cleanEmail);
        set({
          ...fresh,
          referralConfig: get().referralConfig,
          hydrated: true,
          accrualAt: Date.now(),
        });
        syncDeskNow(get, cleanEmail);
      },
      logout: () => {
        clearAccountSession();
        set({ ...emptyDeskData(), hydrated: true, accrualAt: Date.now() });
      },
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
      claimBonusTrade: () => {
        const state = get();
        if (state.status === "Blocked") {
          return { ok: false, error: "Your account is currently restricted." };
        }
        if (state.bonusTradeClaimed) {
          return { ok: false, error: "Level 0 Welcome Bonus Trade has already been claimed." };
        }
        if (state.cycle && state.cycle.status === "active") {
          return { ok: false, error: "A trading cycle is currently running. Please wait for it to finish." };
        }
        const currentLevels = state.levels?.length ? state.levels : DEFAULT_LEVELS;
        const level0 = currentLevels.find((l) => l.id === 0) ?? DEFAULT_LEVELS[0];
        const giftCents = level0.bonusGiftCents ?? 1000;
        set({
          bonusTradeClaimed: true,
          tradingCents: state.tradingCents + giftCents,
          unlockedThrough: Math.max(state.unlockedThrough, 0) as LevelId,
          ledger: pushLedger(state.ledger, {
            kind: "deposit",
            amountCents: giftCents,
            source: `Level 0 Welcome Bonus Gift (${(giftCents / 100).toFixed(2)}) — ready for Auto Trade`,
          }),
        });
        syncDeskNow(get);
        return { ok: true, amountCents: giftCents };
      },
      activate: (levelId, amountCents) => {
        const state = get();
        if (state.status === "Blocked") {
          return { ok: false, error: "Your account is currently restricted." };
        }
        const currentLevels = state.levels?.length ? state.levels : DEFAULT_LEVELS;
        const level = levelById(levelId, currentLevels);
        const unlocked = level.id === 0 || level.id <= state.unlockedThrough || state.tradingCents >= level.minCents;
        if (!unlocked) {
          return { ok: false, error: "Deposit enough funds or complete the previous level to unlock this plan." };
        }
        if (!Number.isFinite(amountCents) || amountCents <= 0) {
          return { ok: false, error: "Enter an amount." };
        }
        const effectiveMaxCents = level.id === 0 ? Math.max(level.maxCents ?? 0, level.bonusGiftCents ?? 0) : level.maxCents;
        if (amountCents < level.minCents || (effectiveMaxCents != null && amountCents > effectiveMaxCents)) {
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
          tradingCents: state.tradingCents - amountCents,
          cycle,
          unlockedThrough: Math.max(state.unlockedThrough, level.id) as LevelId,
          accrualCents: 0,
          accrualAt: Date.now(),
          ledger: pushLedger(state.ledger, {
            kind: "activation",
            amountCents: -amountCents,
            source: `${level.name} started`,
          }),
        });
        syncDeskNow(get);
        return { ok: true };
      },
      claimScheduledEarning: async () => {
        const state = get();
        if (state.pendingBonusTask) return { ok: false, error: "Earnings are paused while a withdrawal bonus task is pending. Complete or cancel it to resume." };
        if (state.status === "Blocked") return { ok: false, error: "Your account is currently restricted." };
        const cycle = state.cycle;
        if (!cycle || cycle.status !== "active") return { ok: false, error: "No active trading cycle is running." };

        const result = await claimCyclePayoutFn({ data: { ownerKey: state.profile.email } });
        if (!result.ok) return { ok: false, error: result.error };

        const currentLevel = levelById(cycle.level, state.levels?.length ? state.levels : DEFAULT_LEVELS);
        const nextDaysLeft = Math.max(0, Number(result.daysLeft ?? Math.max(0, cycle.daysLeft - 1)));
        const nextCycle = result.expired
          ? { ...cycle, status: "expired" as const, daysLeft: 0 }
          : { ...cycle, daysLeft: nextDaysLeft };
        set({
          // The claim RPC is authoritative. Use the server's resulting balance
          // and cycle day counter instead of adding to possibly stale client state.
          withdrawableCents: result.withdrawableCents ?? state.withdrawableCents + result.income,
          accrualCents: 0,
          accrualAt: Date.now(),
          cycle: nextCycle,
          ledger: pushLedger(state.ledger, {
            kind: "income",
            amountCents: result.income,
            source: `Scheduled earning · ${currentLevel.name}`,
          }),
        });
        syncDeskNow(get);

        return {
          ok: true,
          income: result.income,
          expired: Boolean(result.expired),
          daysLeft: Number(result.daysLeft ?? nextDaysLeft),
          withdrawableCents: result.withdrawableCents,
        };
      },
      creditDay: () => {
        const state = get();
        if (state.status === "Blocked") {
          return { ok: false, error: "Your account is currently restricted." };
        }
        const cycle = state.cycle;
        if (!cycle || cycle.status !== "active") return { ok: false, error: "No cycle is running." };
        const income = dailyIncome(cycle.amountCents, cycle.rateBps);
        const daysLeft = cycle.daysLeft - 1;
        const expired = daysLeft <= 0;
        const unlocked = (
          expired ? Math.max(state.unlockedThrough, cycle.level + 1) : state.unlockedThrough
        ) as LevelId;
        const currentLevels = state.levels?.length ? state.levels : DEFAULT_LEVELS;
        const currentLevel = levelById(cycle.level, currentLevels);
        set({
          withdrawableCents: state.withdrawableCents + income,
          accrualCents: 0,
          accrualAt: Date.now(),
          unlockedThrough: unlocked,
          cycle: expired ? { ...cycle, status: "expired", daysLeft: 0 } : { ...cycle, daysLeft },
          ledger: pushLedger(state.ledger, {
            kind: "income",
            amountCents: income,
            source: `${currentLevel.name} daily income`,
          }),
        });
        syncDeskNow(get);
        return { ok: true, income, expired };
      },
      endCycle: () => {
        const state = get();
        const cycle = state.cycle;
        if (!cycle || cycle.status !== "active") return { ok: false, error: "No cycle is running." };
        const unlocked = Math.max(state.unlockedThrough, cycle.level + 1) as LevelId;
        set({
          cycle: { ...cycle, status: "expired", daysLeft: 0 },
          accrualCents: 0,
          unlockedThrough: unlocked,
        });
        syncDeskNow(get);
        return { ok: true };
      },
      addFunds: (amountCents, source = "Account Deposit") => {
        const state = get();
        if (state.status === "Blocked") {
          return { ok: false, error: "Your account is currently restricted." };
        }
        if (!Number.isFinite(amountCents) || amountCents < 1000) {
          return { ok: false, error: "Minimum deposit is $10.00." };
        }
        if (amountCents > 5_000_000) return { ok: false, error: "Maximum single deposit is $50,000." };
        const nextTrading = state.tradingCents + amountCents;
        const task = Math.min(50000, state.depositTaskCents + amountCents);
        const currentLevels = get().levels?.length ? get().levels : DEFAULT_LEVELS;
        const autoUnlocked = currentLevels.reduce<number>(
          (maxLvl, lvl) => (nextTrading >= lvl.minCents ? Math.max(maxLvl, lvl.id) : maxLvl),
          state.unlockedThrough,
        ) as LevelId;
        set({
          tradingCents: nextTrading,
          depositTaskCents: task,
          unlockedThrough: autoUnlocked,
          ledger: pushLedger(state.ledger, {
            kind: "deposit",
            amountCents,
            source,
          }),
        });
        syncDeskNow(get);
        return { ok: true };
      },
      withdraw: async (amountCents, address, networkId) => {
        const state = get();
        if (state.status === "Blocked") {
          return { ok: false, error: "Your account is currently restricted." };
        }
        const result = await submitWithdrawalFn({
          data: {
            ownerKey: state.profile.email,
            amountCents,
            address,
            networkId,
          },
        });
        if (!result.ok) return result;

        await get().hydrateFromServer(state.profile.email);
        return result;
      },
      claimMilestone: (milestoneId) => {
        const state = get();
        if (state.status === "Blocked") {
          return { ok: false, error: "Your account is currently restricted." };
        }
        const activeMilestones = (state.referralConfig?.milestones ?? DEFAULT_REFERRAL_MILESTONES)
          .filter((m) => m.status === "active")
          .sort((a, b) => a.count - b.count);
        const claimedIds = Array.isArray(state.claimedMilestoneIds) ? state.claimedMilestoneIds : [];
        const target = milestoneId
          ? activeMilestones.find((m) => m.id === milestoneId)
          : activeMilestones.find((m) => !claimedIds.includes(m.id));
        if (!target) {
          return { ok: false, error: "No eligible milestone found." };
        }
        if (claimedIds.includes(target.id)) {
          return { ok: false, error: "This milestone reward has already been claimed." };
        }
        const activeReferrals = state.referrals.filter((r) => r.status === "active");

        // Milestones consume referral slots progressively. A 1-referral milestone
        // uses the first referral; the next 3-referral milestone therefore starts
        // at 0/3 after that claim and reaches 3/3 only after three additional
        // active referrals.
        const targetIndex = activeMilestones.findIndex((m) => m.id === target.id);
        const consumedBeforeTarget = activeMilestones
          .slice(0, Math.max(0, targetIndex))
          .filter((m) => claimedIds.includes(m.id))
          .reduce((sum, m) => sum + m.count, 0);
        const milestoneProgress = Math.max(0, activeReferrals.length - consumedBeforeTarget);

        if (milestoneProgress < target.count) {
          return {
            ok: false,
            error: `Requires ${target.count} additional active referral${target.count === 1 ? "" : "s"} for this milestone.`,
          };
        }
        const currentLevels = state.levels?.length ? state.levels : DEFAULT_LEVELS;
        const fallbackLevelCents = state.cycle?.amountCents || levelById(1, currentLevels).minCents;
        const rewardCents = computeMilestoneRewardCents(target, activeReferrals, fallbackLevelCents);
        if (rewardCents <= 0) {
          return { ok: false, error: "Reward amount is not configured yet." };
        }
        set({
          milestoneClaimed: true,
          claimedMilestoneIds: [...claimedIds, target.id],
          withdrawableCents: state.withdrawableCents + rewardCents,
          ledger: pushLedger(state.ledger, {
            kind: "referral",
            amountCents: rewardCents,
            source: `Milestone bonus: ${target.title}`,
          }),
        });
        syncDeskNow(get);
        return { ok: true, amountCents: rewardCents, title: target.title };
      },
      claimTask: (taskId, rewardCents, source) => {
        const state = get();
        if (state.completedTaskIds.includes(taskId)) {
          return { ok: false, error: "Task reward already claimed." };
        }
        set({
          completedTaskIds: [...state.completedTaskIds, taskId],
          tradingCents: state.tradingCents + rewardCents,
          ledger: pushLedger(state.ledger, {
            kind: "deposit",
            amountCents: rewardCents,
            source,
          }),
        });
        syncDeskNow(get);
        return { ok: true };
      },
      checkIn: () => {
        const today = new Date().toISOString().slice(0, 10);
        const state = get();
        if (state.checkedInDate === today) {
          return { ok: false, error: "Already checked in today." };
        }
        set({ checkedInDate: today });
        syncDeskNow(get);
        return { ok: true };
      },
    }),
    {
      name: "tradebot-desk-v3",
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
        claimedMilestoneIds: state.claimedMilestoneIds,
        bonusTradeClaimed: state.bonusTradeClaimed,
        accrualCents: state.accrualCents,
        depositTaskCents: state.depositTaskCents,
        completedTaskIds: state.completedTaskIds,
        checkedInDate: state.checkedInDate,
        joinedAt: state.joinedAt,
        status: state.status,
        vipOverride: state.vipOverride,
        referralConfig: state.referralConfig,
      }),
    },
  ),
);

export function planAvailability(
  levelId: LevelId,
  cycle: Cycle | null,
  unlockedThrough: number,
  tradingCents = 0,
) {
  if (cycle?.status === "active" && cycle.level === levelId) return "active" as const;
  const level = levelById(levelId);
  if (levelId === 0 || levelId <= unlockedThrough || tradingCents >= level.minCents) {
    return "available" as const;
  }
  return "locked" as const;
}

export { LEVELS };

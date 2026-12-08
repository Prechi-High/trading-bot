import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_LEVELS,
  DEFAULT_DAILY_CHECK_IN,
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
  mutateDeskStateFn,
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
  checkInDay: number;
  joinedAt: string;
  status: "Active" | "Inactive" | "Blocked";
  vipOverride?: string;
  debugEarningEnabled?: boolean;
  debugEarningIntervalSeconds?: number;
  referralConfig: ReferralConfig;
  dailyCheckIn: typeof DEFAULT_DAILY_CHECK_IN;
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
  claimBonusTrade: () => Promise<{ ok: true; amountCents: number } | { ok: false; error: string }>;
  activate: (level: LevelId, amountCents: number) => Promise<{ ok: true } | { ok: false; error: string }>;
  claimScheduledEarning: () => Promise<{ ok: true; income: number; expired: boolean; daysLeft: number; withdrawableCents?: number } | { ok: false; error: string }>;
  creditDay: () => Promise<{ ok: true; income: number; expired: boolean } | { ok: false; error: string }>;
  endCycle: () => Promise<{ ok: true } | { ok: false; error: string }>;
  addFunds: (amountCents: number, source?: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  withdraw: (amountCents: number, address: string, networkId: string, bonusPaymentTrackId?: string) => Promise<{ ok: true; id: string; amountCents: number } | { ok: false; error: string }>;
  claimMilestone: (milestoneId?: string) => Promise<{ ok: true; amountCents: number; title: string } | { ok: false; error: string }>;
  claimTask: (taskId: string, rewardCents: number, source: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  checkIn: () => Promise<{ ok: true; amountCents: number; day: number } | { ok: false; error: string }>;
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
    checkInDay: 0,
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
    checkInDay: typeof parsed.checkInDay === "number" ? Math.max(0, Math.floor(parsed.checkInDay)) : 0,
  };
}

async function authoritativeMutation(
  get: () => DeskState,
  action: "claimBonusTrade" | "activate" | "addFunds" | "claimMilestone" | "claimTask" | "creditDay" | "endCycle" | "checkIn",
  extra: Record<string, unknown> = {},
) {
  const ownerKey = get().profile.email;
  const result = await mutateDeskStateFn({ data: { ownerKey, action, ...extra } as any });
  if (result.ok && result.json) get().applyServerDesk(result.json);
  return result;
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
    pendingBonusTask: state.pendingBonusTask,
    withdrawalReceipts: state.withdrawalReceipts,
    assignedWithdrawalTasks: state.assignedWithdrawalTasks,
    accrualCents: state.accrualCents,
    depositTaskCents: state.depositTaskCents,
    completedTaskIds: state.completedTaskIds,
    checkedInDate: state.checkedInDate,
    checkInDay: state.checkInDay,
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
      dailyCheckIn: { ...DEFAULT_DAILY_CHECK_IN, days: DEFAULT_DAILY_CHECK_IN.days.map((item) => ({ ...item })) },
      ...emptyDeskData(),
      setLevels: (levels) => set({ levels }),
      loadLevels: async () => {
        try {
          const res = await loadPublicLevelsFn();
          if (res.levelsJson) {
            const parsed = JSON.parse(res.levelsJson) as Level[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              const welcomeBonus = Math.max(
                0,
                Math.round(Number(res.welcomeBonusCents ?? parsed.find((level) => Number(level.id) === 0)?.bonusGiftCents ?? DEFAULT_LEVELS[0].bonusGiftCents ?? 0)),
              );
              const normalizedLevels = parsed.map((level) =>
                Number(level.id) === 0 ? { ...level, bonusGiftCents: welcomeBonus } : level,
              );
              set({ levels: normalizedLevels });
            }
          }
          if (res.referralConfigJson) {
            const parsedCfg = JSON.parse(res.referralConfigJson) as ReferralConfig;
            if (parsedCfg && Array.isArray(parsedCfg.milestones)) {
              set({ referralConfig: parsedCfg });
            }
          }
          if (res.dailyCheckInJson) {
            const parsedCheckIn = JSON.parse(res.dailyCheckInJson) as typeof DEFAULT_DAILY_CHECK_IN;
            if (parsedCheckIn && Array.isArray(parsedCheckIn.days)) {
              set({
                dailyCheckIn: {
                  enabled: parsedCheckIn.enabled !== false,
                  days: parsedCheckIn.days
                    .map((item) => ({ day: Math.max(1, Math.floor(Number(item.day) || 0)), amountCents: Math.max(0, Math.round(Number(item.amountCents) || 0)) }))
                    .filter((item) => item.day > 0 && item.amountCents > 0)
                    .sort((x, y) => x.day - y.day),
                },
              });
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
      claimBonusTrade: async () => {
        const result = await authoritativeMutation(get, "claimBonusTrade");
        if (!result.ok) return result;
        return { ok: true, amountCents: Number(result.amountCents || 0) };
      },
      activate: async (levelId, amountCents) => {
        const result = await authoritativeMutation(get, "activate", { levelId, amountCents });
        if (!result.ok) return result;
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
      creditDay: async () => {
        const result = await authoritativeMutation(get, "creditDay");
        if (!result.ok) return result;
        return { ok: true, income: Number(result.income || 0), expired: Boolean(result.expired) };
      },
      endCycle: async () => {
        const result = await authoritativeMutation(get, "endCycle");
        if (!result.ok) return result;
        return { ok: true };
      },
      addFunds: async (amountCents, source = "Account Deposit") => {
        const result = await authoritativeMutation(get, "addFunds", { amountCents, source });
        if (!result.ok) return result;
        return { ok: true };
      },
      withdraw: async (amountCents, address, networkId, bonusPaymentTrackId) => {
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
            bonusPaymentTrackId,
          },
        });
        if (!result.ok) return result;

        await get().hydrateFromServer(state.profile.email);
        return result;
      },
      claimMilestone: async (milestoneId) => {
        const result = await authoritativeMutation(get, "claimMilestone", { milestoneId });
        if (!result.ok) return result;
        return { ok: true, amountCents: Number(result.amountCents || 0), title: String(result.title || "") };
      },
      claimTask: async (taskId) => {
        const result = await authoritativeMutation(get, "claimTask", { taskId });
        if (!result.ok) return result;
        return { ok: true };
      },
      checkIn: async () => {
        const result = await authoritativeMutation(get, "checkIn");
        if (!result.ok) return result;
        return { ok: true, amountCents: Number(result.amountCents || 0), day: Number(result.day || 1) };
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
        checkInDay: state.checkInDay,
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

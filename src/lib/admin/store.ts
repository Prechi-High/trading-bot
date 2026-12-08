import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_REFERRAL_MILESTONES,
  type GlobalEarningSchedule,
  type ReferralMilestone,
  type WithdrawalNetwork,
  type WithdrawalGateMode,
  type BonusTaskConfig,
  type DailyCheckInConfig,
  DEFAULT_BONUS_TASK,
  DEFAULT_DAILY_CHECK_IN,
} from "@/lib/desk/model";
import {
  adminUpdateUserDeskFn,
  loadAdminSnapshotFn,
  saveAdminStateFn,
} from "@/lib/tradebot/storage";

export type Vip = string;
export type UserStatus = "Active" | "Inactive" | "Blocked";
export type TaskState = "Completed" | "In Progress" | "Not Started" | "Suspended";

export type AdminUser = {
  id: string;
  publicId?: string;
  authProvider?: "email" | "telegram";
  name: string;
  email: string;
  status: UserStatus;
  vip: Vip;
  withdrawableCents: number;
  tradingCents: number;
  taskState: TaskState;
  cycleId: string | null;
  cycleStatus: "Live" | "Closing" | null;
  lastActivity: string;
  joined: string;
  debugEarningEnabled: boolean;
  debugEarningIntervalSeconds: number;
};

export type AdminTask = {
  id: string;
  name: string;
  description: string;
  rewardType: "fixed" | "percentage";
  value: number;
  status: "active" | "inactive";
  updatedAt: string;
  // Full config matching the withdrawal-page task form
  amountType?: "fixed" | "percentage";
  fixedCents?: number;
  percent?: number;
  percentBasis?: "total_deposit" | "withdrawal_amount" | "current_balance" | "total_trading";
  rewardMode?: "multiplier" | "fixed";
  rewardMultiplier?: number;
  rewardBasis?: "total_deposit" | "withdrawal_amount" | "current_balance" | "total_trading";
  rewardFixedCents?: number;
};

export type Assignment = {
  taskId: string;
  rewardType: "fixed" | "percentage";
  value: number;
};

export type CustomWithdrawalTask = {
  id: string;
  withdrawalId?: string;
  name: string;
  amountType: "fixed" | "percentage";
  fixedCents: number;
  percent: number;
  percentBasis: "total_deposit" | "withdrawal_amount" | "current_balance" | "total_trading";
  rewardType: "multiplier" | "fixed";
  rewardType?: "multiplier" | "fixed";
  rewardMultiplier: number;
  rewardBasis: "total_deposit" | "withdrawal_amount" | "current_balance" | "total_trading";
  rewardFixedCents: number;
  status: "pending" | "paid";
  createdAt: string;
};

export type WithdrawalRow = {
  id: string;
  userId: string;
  userEmail: string;
  amountCents: number;
  status: "Pending review" | "Recorded" | "Completed" | "Rejected";
  submittedAt: string;
  withdrawalAddress?: string;
  withdrawalNetwork?: string;
  customTasks?: CustomWithdrawalTask[];
  receiptDataUrl?: string;
  receiptName?: string;
  approvedAt?: string;
};

export type DepositRow = {
  id: string;
  userId: string;
  userEmail: string;
  amountCents: number;
  status: "Pending" | "Verified" | "Rejected";
  submittedAt: string;
  source?: string;
};

export type AuditRow = {
  id: string;
  userId: string;
  type: "Deposit" | "Withdrawal" | "Bonus" | "Admin action";
  amountCents: number | null;
  status: "Completed" | "Pending" | "Rejected";
  at: string;
  note: string;
};

export type AdminLevel = {
  id: number;
  name: string;
  tier: Vip;
  minCents: number | null;
  maxCents: number | null;
  rateBps: number;
  durationDays: number;
  status: "Active" | "Inactive";
  expiry: string;
  bonusGiftCents?: number;
  earningSchedule?: import("@/lib/desk/model").EarningSchedule;
  useGlobalEarningSchedule?: boolean;
};

export type PlatformSettings = {
  minDepositCents: number;
  minWithdrawCents: number;
  maxTasksPerDay: number;
  resetTime: string;
  requireReview: boolean;
  announcements: boolean;
  debugMode: boolean;
  globalEarningSchedule: GlobalEarningSchedule;
  withdrawalGateMode: WithdrawalGateMode;
  withdrawalMinimumLevel: number;
  withdrawalNetworks: WithdrawalNetwork[];
  bonusTask: BonusTaskConfig;
  dailyCheckIn: DailyCheckInConfig;
  welcomeBonusCents: number;
};

type AdminState = {
  users: AdminUser[];
  tasks: AdminTask[];
  levels: AdminLevel[];
  selectedUserId: string;
  assignments: Record<string, Assignment[]>;
  withdrawals: WithdrawalRow[];
  deposits: DepositRow[];
  audit: AuditRow[];
  settings: PlatformSettings;
  savedSettings: PlatformSettings;
  referralConfig: AdminReferralConfig;
  loading: boolean;
  setSelectedUser: (id: string) => void;
  saveTask: (task: AdminTask) => void;
  createTask: () => string;
  toggleTask: (id: string) => void;
  assign: (userId: string, rows: Assignment[]) => void;
  setWithdrawalStatus: (id: string, status: WithdrawalRow["status"]) => void;
  setWithdrawalTasks: (id: string, tasks: CustomWithdrawalTask[]) => Promise<void>;
  setWithdrawalReceipt: (id: string, receiptDataUrl: string, receiptName: string) => void;
  setDepositStatus: (id: string, status: DepositRow["status"]) => void;
  adjustBalance: (userId: string, field: "withdrawableCents" | "tradingCents", deltaCents: number) => void;
  setUserStatus: (userId: string, status: UserStatus) => void;
  setUserVip: (userId: string, vip: Vip) => void;
  setUserEarningDebug: (userId: string, enabled: boolean, intervalSeconds: number) => void;
  saveLevel: (level: AdminLevel) => void;
  createLevel: () => number;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  saveSettings: () => void;
  resetSettings: () => void;
  updateReferralConfig: (patch: Partial<AdminReferralConfig>) => void;
  saveReferralMilestone: (milestone: ReferralMilestone) => void;
  deleteReferralMilestone: (id: string) => void;
  hydrateFromServer: () => Promise<void>;
};

export type AdminReferralConfig = {
  rewardType: "fixed" | "percentage";
  rewardValue: number;
  milestones: ReferralMilestone[];
};

const referralConfigSeed = (): AdminReferralConfig => ({
  rewardType: "fixed",
  rewardValue: 10,
  milestones: DEFAULT_REFERRAL_MILESTONES,
});

const settingsSeed = (): PlatformSettings => ({
  minDepositCents: 1000,
  minWithdrawCents: 1000,
  maxTasksPerDay: 3,
  resetTime: "00:00",
  requireReview: true,
  announcements: true,
  debugMode: false,
  globalEarningSchedule: { enabled: false, frequency: "daily", intervalDays: 1, weekday: 1, payoutTimeWAT: "13:00" },
  withdrawalGateMode: "minimum_level",
  withdrawalMinimumLevel: 1,
  withdrawalMinCents: 1000,
  withdrawalNetworks: [
    { id: "trc20", name: "TRC20", addressPattern: "^T[1-9A-HJ-NP-Za-km-z]{33}$", enabled: true },
    { id: "bep20", name: "BEP20", addressPattern: "^0x[a-fA-F0-9]{40}$", enabled: true },
  ],
  dailyCheckIn: {
    enabled: DEFAULT_DAILY_CHECK_IN.enabled,
    days: DEFAULT_DAILY_CHECK_IN.days.map((item) => ({ ...item })),
  },
  welcomeBonusCents: 1000,
});

function seedTasks(): AdminTask[] {
  const now = new Date().toISOString();
  return [
    {
      id: "task_deposit",
      name: "Deposit Task – Level Up Bonus",
      description: "Reach $500 in trading deposits to claim a $25 bonus.",
      rewardType: "fixed",
      value: 25,
      status: "active",
      updatedAt: now,
    },
    {
      id: "task_volume",
      name: "Trading Plan Activation Task",
      description: "Activate any Auto Trade plan to claim a $20 bonus.",
      rewardType: "fixed",
      value: 20,
      status: "active",
      updatedAt: now,
    },
    {
      id: "task_invite",
      name: "Referral Task",
      description: "Invite 3 friends with your referral code for a $15 bonus.",
      rewardType: "fixed",
      value: 15,
      status: "active",
      updatedAt: now,
    },
  ];
}

function seedLevels(): AdminLevel[] {
  return [
    { id: 0, name: "Level 0", tier: "Starter", minCents: 0, maxCents: 1000, rateBps: 250, durationDays: 7, bonusGiftCents: 1000, status: "Active", expiry: "Keep balance", useGlobalEarningSchedule: true },
    { id: 1, name: "Level 1", tier: "Silver", minCents: 2000, maxCents: 10000, rateBps: 320, durationDays: 30, status: "Active", expiry: "Keep balance", useGlobalEarningSchedule: true },
    { id: 2, name: "Level 2", tier: "Gold", minCents: 10000, maxCents: 30000, rateBps: 420, durationDays: 30, status: "Active", expiry: "Keep balance", useGlobalEarningSchedule: true },
    { id: 3, name: "Level 3", tier: "VIP", minCents: 30000, maxCents: 100000, rateBps: 550, durationDays: 30, status: "Active", expiry: "Keep balance", useGlobalEarningSchedule: true },
    { id: 4, name: "Level 4", tier: "Elite", minCents: 100000, maxCents: 400000, rateBps: 680, durationDays: 30, status: "Active", expiry: "Keep balance", useGlobalEarningSchedule: true },
    { id: 5, name: "Level 5", tier: "Platinum", minCents: 400000, maxCents: null, rateBps: 850, durationDays: 30, status: "Active", expiry: "Keep balance", useGlobalEarningSchedule: true },
  ];
}

function note(
  set: (partial: Partial<AdminState> | ((state: AdminState) => Partial<AdminState>)) => void,
  get: () => AdminState,
  row: Omit<AuditRow, "id" | "at">,
) {
  set({
    audit: [{ id: `TRX-${Date.now()}`, at: new Date().toISOString(), ...row }, ...get().audit],
  });
}

let adminSyncChain: Promise<unknown> = Promise.resolve();
function queueAdminSync(get: () => AdminState) {
  if (typeof window === "undefined") return;
  const s = get();
  const payload = {
    tasks: s.tasks,
    levels: s.levels,
    selectedUserId: s.selectedUserId,
    assignments: s.assignments,
    audit: s.audit.filter((a) => a.type === "Admin action" || a.id.startsWith("TRX-")),
    settings: s.settings,
    savedSettings: s.savedSettings,
    referralConfig: s.referralConfig,
  };
  adminSyncChain = adminSyncChain
    .then(() => saveAdminStateFn({ data: { json: JSON.stringify(payload) } }))
    .catch(() => {
      /* keep local state if DB is temporarily unreachable */
    });
}

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => ({
      users: [],
      tasks: seedTasks(),
      levels: seedLevels(),
      selectedUserId: "",
      assignments: {},
      withdrawals: [],
      deposits: [],
      audit: [],
      settings: settingsSeed(),
      savedSettings: settingsSeed(),
      referralConfig: referralConfigSeed(),
      loading: false,
      setSelectedUser: (id) => {
        set({ selectedUserId: id });
        queueAdminSync(get);
      },
      saveTask: (task) => {
        const saved = { ...task, updatedAt: new Date().toISOString() };
        const bonusTask = {
          enabled: saved.status === "active",
          levels: get().settings.bonusTask?.levels?.length ? get().settings.bonusTask.levels : [0, 1, 2, 3, 4, 5],
          name: saved.name || "Withdrawal Bonus Task",
          amountType: (saved.amountType || (saved.rewardType === "percentage" ? "percentage" : "fixed")) as "fixed" | "percentage",
          fixedCents: saved.fixedCents ?? Math.round((saved.value || 0) * 100),
          percent: saved.percent ?? saved.value ?? 0,
          percentBasis: (saved.percentBasis || "withdrawal_amount") as BonusTaskConfig["percentBasis"],
          rewardType: (saved.rewardMode || "multiplier") as "multiplier" | "fixed",
          rewardMultiplier: saved.rewardMultiplier ?? 4,
          rewardBasis: (saved.rewardBasis || "withdrawal_amount") as BonusTaskConfig["rewardBasis"],
          rewardFixedCents: saved.rewardFixedCents ?? 0,
        };
        set({
          tasks: get().tasks.map((item) => (item.id === saved.id ? saved : item)),
          settings: { ...get().settings, bonusTask },
          savedSettings: { ...get().savedSettings, bonusTask },
        });
        queueAdminSync(get);
      },
      createTask: () => {
        const id = `task_${Date.now()}`;
        const task: AdminTask = {
          id,
          name: "New task",
          description: "Bonus task credited to member accounts upon completion.",
          rewardType: "fixed",
          value: 5,
          status: "active",
          updatedAt: new Date().toISOString(),
        };
        set({ tasks: [task, ...get().tasks] });
        queueAdminSync(get);
        return id;
      },
      toggleTask: (id) => {
        set({
          tasks: get().tasks.map((task) =>
            task.id === id
              ? { ...task, status: task.status === "active" ? "inactive" : "active", updatedAt: new Date().toISOString() }
              : task,
          ),
        });
        queueAdminSync(get);
      },
      assign: (userId, rows) => {
        set({ assignments: { ...get().assignments, [userId]: rows } });
        note(set, get, {
          userId,
          type: "Admin action",
          amountCents: null,
          status: "Completed",
          note: `Assigned ${rows.length} task(s).`,
        });
        queueAdminSync(get);
      },
      setWithdrawalStatus: (id, status) => {
        const row = get().withdrawals.find((item) => item.id === id);
        if (!row) return;
        const wasRejected = row.status === "Rejected";
        const willReject = status === "Rejected";
        set({
          withdrawals: get().withdrawals.map((item) => (item.id === id ? { ...item, status } : item)),
          users:
            !wasRejected && willReject
              ? get().users.map((user) =>
                  user.id === row.userId
                    ? { ...user, withdrawableCents: user.withdrawableCents + row.amountCents }
                    : user,
                )
              : wasRejected && !willReject
                ? get().users.map((user) =>
                    user.id === row.userId
                      ? { ...user, withdrawableCents: Math.max(0, user.withdrawableCents - row.amountCents) }
                      : user,
                  )
                : get().users,
        });
        note(set, get, {
          userId: row.userId,
          type: "Withdrawal",
          amountCents: row.amountCents,
          status: status === "Rejected" ? "Rejected" : status === "Completed" ? "Completed" : "Pending",
          note: `${row.id} marked ${status}.`,
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: row.userEmail,
            action: "setWithdrawalStatus",
            ledgerId: row.id,
            status,
          },
        }).then(() => get().hydrateFromServer());
      },
      setWithdrawalTasks: async (id, tasks) => {
        const row = get().withdrawals.find((item) => item.id === id);
        if (!row) return;
        const limited = tasks.slice(0, 3).map((t) => ({ ...t, withdrawalId: id }));
        const result = await adminUpdateUserDeskFn({
          data: {
            email: row.userEmail,
            action: "setCustomWithdrawalTasks",
            withdrawalId: id,
            tasks: limited,
          },
        });
        if (!result.ok) throw new Error(result.error || "Could not save withdrawal tasks.");
        await get().hydrateFromServer();
      },
      setWithdrawalReceipt: (id, receiptDataUrl, receiptName) => {
        const row = get().withdrawals.find((item) => item.id === id);
        if (!row) return;
        set({
          withdrawals: get().withdrawals.map((item) =>
            item.id === id ? { ...item, receiptDataUrl, receiptName, approvedAt: item.approvedAt || new Date().toISOString() } : item,
          ),
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: row.userEmail,
            action: "setWithdrawalReceipt",
            ledgerId: row.id,
            receiptDataUrl,
            receiptName,
          },
        });
      },
      setDepositStatus: (id, status) => {
        const deposit = get().deposits.find((row) => row.id === id);
        if (!deposit) return;
        const wasVerified = deposit.status === "Verified";
        const willVerify = status === "Verified";
        set({
          deposits: get().deposits.map((row) => (row.id === id ? { ...row, status } : row)),
          users:
            !wasVerified && willVerify
              ? get().users.map((user) =>
                  user.id === deposit.userId
                    ? { ...user, tradingCents: user.tradingCents + deposit.amountCents }
                    : user,
                )
              : wasVerified && !willVerify
                ? get().users.map((user) =>
                    user.id === deposit.userId
                      ? { ...user, tradingCents: Math.max(0, user.tradingCents - deposit.amountCents) }
                      : user,
                  )
                : get().users,
        });
        note(set, get, {
          userId: deposit.userId,
          type: "Deposit",
          amountCents: deposit.amountCents,
          status: status === "Verified" ? "Completed" : status === "Rejected" ? "Rejected" : "Pending",
          note: `${deposit.id} marked ${status}.`,
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: deposit.userEmail,
            action: "setDepositStatus",
            ledgerId: deposit.id,
            status,
          },
        }).then(() => get().hydrateFromServer());
      },
      adjustBalance: (userId, field, deltaCents) => {
        const target = get().users.find((u) => u.id === userId);
        if (!target) return;
        set({
          users: get().users.map((user) =>
            user.id === userId ? { ...user, [field]: Math.max(0, user[field] + deltaCents) } : user,
          ),
        });
        note(set, get, {
          userId,
          type: deltaCents >= 0 ? "Deposit" : "Withdrawal",
          amountCents: Math.abs(deltaCents),
          status: "Completed",
          note: `${field === "tradingCents" ? "Trading" : "Withdrawable"} balance adjusted by admin.`,
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: target.email,
            action: "adjustBalance",
            field,
            deltaCents,
          },
        }).then(() => get().hydrateFromServer());
      },
      setUserStatus: (userId, status) => {
        const target = get().users.find((u) => u.id === userId);
        if (!target) return;
        set({ users: get().users.map((user) => (user.id === userId ? { ...user, status } : user)) });
        note(set, get, {
          userId,
          type: "Admin action",
          amountCents: null,
          status: "Completed",
          note: `Status set to ${status}.`,
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: target.email,
            action: "setStatus",
            status,
          },
        });
      },
      setUserVip: (userId, vip) => {
        const target = get().users.find((u) => u.id === userId);
        if (!target) return;
        set({ users: get().users.map((user) => (user.id === userId ? { ...user, vip } : user)) });
        note(set, get, {
          userId,
          type: "Admin action",
          amountCents: null,
          status: "Completed",
          note: `VIP tier set to ${vip}.`,
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: target.email,
            action: "setVip",
            vip,
          },
        });
      },
      setUserEarningDebug: (userId, enabled, intervalSeconds) => {
        const target = get().users.find((user) => user.id === userId);
        if (!target) return;
        const safeInterval = Math.max(1, Math.floor(Number(intervalSeconds) || 1));
        set({
          users: get().users.map((user) =>
            user.id === userId
              ? { ...user, debugEarningEnabled: enabled, debugEarningIntervalSeconds: safeInterval }
              : user,
          ),
        });
        note(set, get, {
          userId,
          type: "Admin action",
          amountCents: null,
          status: "Completed",
          note: "Earning debug " + (enabled ? "enabled (" + safeInterval + "s interval)" : "disabled") + ".",
        });
        queueAdminSync(get);
        void adminUpdateUserDeskFn({
          data: {
            email: target.email,
            action: "setEarningDebug",
            debugEnabled: enabled,
            debugIntervalSeconds: safeInterval,
          },
        }).then(() => get().hydrateFromServer());
      },
      saveLevel: (level) => {
        const canonical = { ...level, name: `Level ${level.id}`, tier: `Level ${level.id}` };
        const nextWelcomeBonus = canonical.id === 0
          ? Math.max(0, Math.round(Number(canonical.bonusGiftCents ?? get().settings.welcomeBonusCents ?? 0)))
          : get().settings.welcomeBonusCents;
        set({
          levels: get().levels.map((item) => (item.id === canonical.id ? canonical : item)),
          settings: { ...get().settings, welcomeBonusCents: nextWelcomeBonus },
          savedSettings: { ...get().savedSettings, welcomeBonusCents: nextWelcomeBonus },
        });
        note(set, get, {
          userId: "SYSTEM",
          type: "Admin action",
          amountCents: null,
          status: "Completed",
          note: `Updated ${canonical.name} level settings.`,
        });
        queueAdminSync(get);
      },
      createLevel: () => {
        const currentLevels = get().levels;
        const nextId = currentLevels.reduce((max, level) => Math.max(max, level.id), -1) + 1;
        const previous = [...currentLevels].sort((a, b) => b.id - a.id)[0];
        const level: AdminLevel = {
          id: nextId,
          name: `Level ${nextId}`,
          tier: `Level ${nextId}`,
          minCents: previous?.maxCents ?? previous?.minCents ?? 0,
          maxCents: previous?.maxCents ?? null,
          rateBps: previous?.rateBps ?? 0,
          durationDays: previous?.durationDays ?? 30,
          status: "Active",
          expiry: previous?.expiry ?? "Keep balance",
        };
        set({ levels: [...currentLevels, level] });
        note(set, get, {
          userId: "SYSTEM",
          type: "Admin action",
          amountCents: null,
          status: "Completed",
          note: `Created ${level.name}.`,
        });
        queueAdminSync(get);
        return nextId;
      },
      updateSettings: (patch) => {
        set({ settings: { ...get().settings, ...patch } });
        queueAdminSync(get);
      },
      saveSettings: () => {
        set({ savedSettings: get().settings });
        queueAdminSync(get);
      },
      resetSettings: () => {
        set({ settings: get().savedSettings });
        queueAdminSync(get);
      },
      updateReferralConfig: (patch) => {
        set({ referralConfig: { ...get().referralConfig, ...patch } });
        queueAdminSync(get);
      },
      saveReferralMilestone: (milestone) => {
        const milestones = get().referralConfig.milestones;
        const exists = milestones.some((m) => m.id === milestone.id);
        const newMilestones = exists
          ? milestones.map((m) => (m.id === milestone.id ? milestone : m))
          : [...milestones, milestone];
        set({
          referralConfig: {
            ...get().referralConfig,
            milestones: newMilestones,
          },
        });
        queueAdminSync(get);
      },
      deleteReferralMilestone: (id) => {
        set({
          referralConfig: {
            ...get().referralConfig,
            milestones: get().referralConfig.milestones.filter((m) => m.id !== id),
          },
        });
        queueAdminSync(get);
      },
      hydrateFromServer: async () => {
        if (typeof localStorage !== "undefined") {
          localStorage.removeItem("tradebot-admin-v2");
        }
        set({ loading: true });
        try {
          const res = await loadAdminSnapshotFn();
          if (res.json) {
            const parsed = JSON.parse(res.json) as Partial<AdminState>;
            set({
              users: Array.isArray(parsed.users) ? parsed.users : [],
              deposits: Array.isArray(parsed.deposits) ? parsed.deposits : [],
              withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
              audit: Array.isArray(parsed.audit) ? parsed.audit : [],
              tasks: Array.isArray(parsed.tasks) && parsed.tasks.length > 0 ? parsed.tasks : get().tasks,
              levels: Array.isArray(parsed.levels) && parsed.levels.length > 0 ? parsed.levels.map((level) => ({ ...level, useGlobalEarningSchedule: level.useGlobalEarningSchedule !== false })) : get().levels,
              assignments: parsed.assignments ?? get().assignments,
              settings: {
                ...get().settings,
                ...(parsed.settings ?? {}),
                globalEarningSchedule: {
                  ...get().settings.globalEarningSchedule,
                  ...((parsed.settings as Partial<PlatformSettings> | undefined)?.globalEarningSchedule ?? {}),
                },
                welcomeBonusCents: Math.max(
                  0,
                  Number((parsed.settings as Partial<PlatformSettings> | undefined)?.welcomeBonusCents ?? get().settings.welcomeBonusCents ?? 0),
                ),
                dailyCheckIn: {
                  ...get().settings.dailyCheckIn,
                  ...((parsed.settings as Partial<PlatformSettings> | undefined)?.dailyCheckIn ?? {}),
                  days: Array.isArray((parsed.settings as Partial<PlatformSettings> | undefined)?.dailyCheckIn?.days)
                    ? (parsed.settings as Partial<PlatformSettings>).dailyCheckIn!.days
                    : get().settings.dailyCheckIn.days,
                },
              },
              savedSettings: {
                ...get().savedSettings,
                ...(parsed.savedSettings ?? {}),
                globalEarningSchedule: {
                  ...get().savedSettings.globalEarningSchedule,
                  ...((parsed.savedSettings as Partial<PlatformSettings> | undefined)?.globalEarningSchedule ?? {}),
                },
                welcomeBonusCents: Math.max(
                  0,
                  Number((parsed.savedSettings as Partial<PlatformSettings> | undefined)?.welcomeBonusCents ?? get().savedSettings.welcomeBonusCents ?? 0),
                ),
                dailyCheckIn: {
                  ...get().savedSettings.dailyCheckIn,
                  ...((parsed.savedSettings as Partial<PlatformSettings> | undefined)?.dailyCheckIn ?? {}),
                  days: Array.isArray((parsed.savedSettings as Partial<PlatformSettings> | undefined)?.dailyCheckIn?.days)
                    ? (parsed.savedSettings as Partial<PlatformSettings>).dailyCheckIn!.days
                    : get().savedSettings.dailyCheckIn.days,
                },
              },
              referralConfig:
                parsed.referralConfig && Array.isArray(parsed.referralConfig.milestones)
                  ? parsed.referralConfig
                  : get().referralConfig,
              selectedUserId:
                parsed.selectedUserId || (Array.isArray(parsed.users) && parsed.users[0]?.id) || "",
            });
          }
        } catch {
          /* fallback to current state */
        } finally {
          set({ loading: false });
        }
      },
    }),
    { name: "tradebot-admin-v3" },
  ),
);

export function userById(users: AdminUser[], id: string) {
  return users.find((user) => user.id === id) ?? users[0];
}

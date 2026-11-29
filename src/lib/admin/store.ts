import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Vip = "Starter" | "Silver" | "Gold" | "VIP" | "Elite" | "Platinum";
export type UserStatus = "Active" | "Inactive" | "Blocked";
export type TaskState = "Completed" | "In Progress" | "Not Started" | "Suspended";

export type AdminUser = {
  id: string;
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
};

export type AdminTask = {
  id: string;
  name: string;
  description: string;
  rewardType: "fixed" | "percentage";
  value: number;
  status: "active" | "inactive";
  updatedAt: string;
};

export type Assignment = {
  taskId: string;
  rewardType: "fixed" | "percentage";
  value: number;
};

export type WithdrawalRow = {
  id: string;
  userId: string;
  amountCents: number;
  status: "Pending review" | "Recorded" | "Completed" | "Rejected";
  submittedAt: string;
};

export type DepositRow = {
  id: string;
  userId: string;
  amountCents: number;
  status: "Pending" | "Verified" | "Rejected";
  submittedAt: string;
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
};

export type PlatformSettings = {
  minWithdrawCents: number;
  maxTasksPerDay: number;
  resetTime: string;
  requireReview: boolean;
  announcements: boolean;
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
  setSelectedUser: (id: string) => void;
  saveTask: (task: AdminTask) => void;
  createTask: () => string;
  toggleTask: (id: string) => void;
  assign: (userId: string, rows: Assignment[]) => void;
  setWithdrawalStatus: (id: string, status: WithdrawalRow["status"]) => void;
  setDepositStatus: (id: string, status: DepositRow["status"]) => void;
  adjustBalance: (userId: string, field: "withdrawableCents" | "tradingCents", deltaCents: number) => void;
  setUserStatus: (userId: string, status: UserStatus) => void;
  setUserVip: (userId: string, vip: Vip) => void;
  saveLevel: (level: AdminLevel) => void;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  saveSettings: () => void;
  resetSettings: () => void;
};

const stamp = (daysAgo: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const settingsSeed = (): PlatformSettings => ({
  minWithdrawCents: 1000,
  maxTasksPerDay: 3,
  resetTime: "00:00",
  requireReview: true,
  announcements: true,
});

function seedTasks(): AdminTask[] {
  return [
    ["task_deposit", "Deposit Task – Level Up Bonus", "Reach a play-fund target inside the desk.", "fixed", 25, "active", stamp(0, 10, 24)],
    ["task_volume", "Trading Volume Task", "A simulated volume goal. No market order is placed.", "percentage", 2, "active", stamp(1, 16, 11)],
    ["task_invite", "Referral Task", "Record a play-money reward when someone joins this preview.", "fixed", 15, "active", stamp(2, 9, 37)],
    ["task_login", "Daily Login Task", "Open the desk once today.", "fixed", 1, "active", stamp(3, 15, 20)],
  ].map(([id, name, description, rewardType, value, status, updatedAt]) => ({
    id: id as string,
    name: name as string,
    description: description as string,
    rewardType: rewardType as AdminTask["rewardType"],
    value: value as number,
    status: status as AdminTask["status"],
    updatedAt: updatedAt as string,
  }));
}

function seedLevels(): AdminLevel[] {
  return [
    { id: 0, name: "Starter", tier: "Starter", minCents: 0, maxCents: 49900, rateBps: 248, durationDays: 30, status: "Active", expiry: "Keep balance" },
    { id: 1, name: "Silver", tier: "Silver", minCents: 50000, maxCents: 199900, rateBps: 320, durationDays: 30, status: "Active", expiry: "Keep balance" },
    { id: 2, name: "Gold", tier: "Gold", minCents: 200000, maxCents: 499900, rateBps: 420, durationDays: 30, status: "Active", expiry: "Keep balance" },
    { id: 3, name: "VIP", tier: "VIP", minCents: 500000, maxCents: 999900, rateBps: 480, durationDays: 30, status: "Active", expiry: "Keep balance" },
    { id: 4, name: "Elite", tier: "Elite", minCents: 1000000, maxCents: 2499900, rateBps: 500, durationDays: 30, status: "Active", expiry: "Keep balance" },
    { id: 5, name: "Platinum", tier: "Platinum", minCents: 2500000, maxCents: null, rateBps: 550, durationDays: 30, status: "Inactive", expiry: "Pause cycle" },
  ];
}

function note(set: (partial: Partial<AdminState> | ((state: AdminState) => Partial<AdminState>)) => void, get: () => AdminState, row: Omit<AuditRow, "id" | "at">) {
  set({
    audit: [{ id: `TRX-${Date.now()}`, at: new Date().toISOString(), ...row }, ...get().audit],
  });
}

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => ({
      users: [
        { id: "USR-7842", name: "James Okafor", email: "james.okafor@example.com", status: "Active", vip: "Gold", withdrawableCents: 42000, tradingCents: 284000, taskState: "Completed", cycleId: "#7842", cycleStatus: "Live", lastActivity: "2 min ago", joined: "Oct 12, 2026" },
        { id: "USR-6631", name: "Chioma Daniels", email: "chioma.daniels@example.com", status: "Active", vip: "VIP", withdrawableCents: 125000, tradingCents: 648000, taskState: "In Progress", cycleId: "#7841", cycleStatus: "Live", lastActivity: "5 min ago", joined: "Sep 2, 2026" },
        { id: "USR-4470", name: "Michael Adebayo", email: "michael.adebayo@example.com", status: "Active", vip: "Silver", withdrawableCents: 12000, tradingCents: 98000, taskState: "In Progress", cycleId: "#7840", cycleStatus: "Live", lastActivity: "12 min ago", joined: "Aug 18, 2026" },
        { id: "USR-3395", name: "Tolu Ajayi", email: "tolu.ajayi@example.com", status: "Active", vip: "Gold", withdrawableCents: 76000, tradingCents: 320000, taskState: "Completed", cycleId: "#7839", cycleStatus: "Closing", lastActivity: "18 min ago", joined: "Jul 9, 2026" },
        { id: "USR-2281", name: "Samuel Eze", email: "samuel.eze@example.com", status: "Inactive", vip: "Starter", withdrawableCents: 0, tradingCents: 10000, taskState: "Not Started", cycleId: null, cycleStatus: null, lastActivity: "3 hours ago", joined: "Nov 1, 2026" },
        { id: "USR-9932", name: "Ada Nwosu", email: "ada.nwosu@example.com", status: "Active", vip: "Elite", withdrawableCents: 230000, tradingCents: 1254000, taskState: "In Progress", cycleId: "#7842", cycleStatus: "Live", lastActivity: "4 min ago", joined: "May 22, 2026" },
        { id: "USR-8871", name: "Femi Oladipo", email: "femi.oladipo@example.com", status: "Blocked", vip: "Silver", withdrawableCents: 0, tradingCents: 0, taskState: "Suspended", cycleId: null, cycleStatus: null, lastActivity: "2 days ago", joined: "Apr 3, 2026" },
        { id: "USR-7753", name: "Grace Ibeh", email: "grace.ibeh@example.com", status: "Active", vip: "Starter", withdrawableCents: 8000, tradingCents: 56000, taskState: "In Progress", cycleId: "#7841", cycleStatus: "Live", lastActivity: "27 min ago", joined: "Oct 30, 2026" },
        { id: "USR-6610", name: "Kelechi Umeh", email: "kelechi.umeh@example.com", status: "Active", vip: "Gold", withdrawableCents: 104000, tradingCents: 422000, taskState: "Completed", cycleId: "#7840", cycleStatus: "Live", lastActivity: "36 min ago", joined: "Jun 14, 2026" },
        { id: "USR-5509", name: "Ruth Ekene", email: "ruth.ekene@example.com", status: "Inactive", vip: "Silver", withdrawableCents: 0, tradingCents: 22000, taskState: "Not Started", cycleId: null, cycleStatus: null, lastActivity: "1 hour ago", joined: "Nov 20, 2026" },
      ],
      tasks: seedTasks(),
      levels: seedLevels(),
      selectedUserId: "USR-7842",
      assignments: {},
      withdrawals: [
        { id: "WTH-98241", userId: "USR-7842", amountCents: 120000, status: "Pending review", submittedAt: stamp(0, 10, 14) },
        { id: "WTH-98240", userId: "USR-6631", amountCents: 50000, status: "Pending review", submittedAt: stamp(0, 10, 2) },
        { id: "WTH-98239", userId: "USR-4470", amountCents: 200000, status: "Pending review", submittedAt: stamp(0, 9, 58) },
        { id: "WTH-98238", userId: "USR-3395", amountCents: 32000, status: "Completed", submittedAt: stamp(1, 18, 41) },
        { id: "WTH-98237", userId: "USR-7753", amountCents: 80000, status: "Completed", submittedAt: stamp(1, 16, 20) },
      ],
      deposits: [
        { id: "DEP-8801", userId: "USR-7842", amountCents: 120000, status: "Verified", submittedAt: stamp(0, 10, 14) },
        { id: "DEP-8800", userId: "USR-6631", amountCents: 50000, status: "Verified", submittedAt: stamp(1, 21, 47) },
        { id: "DEP-8799", userId: "USR-4470", amountCents: 200000, status: "Pending", submittedAt: stamp(1, 16, 21) },
        { id: "DEP-8798", userId: "USR-9932", amountCents: 32000, status: "Verified", submittedAt: stamp(2, 15, 19) },
        { id: "DEP-8797", userId: "USR-7753", amountCents: 80000, status: "Rejected", submittedAt: stamp(2, 11, 8) },
      ],
      audit: [
        { id: "TRX-104928", userId: "USR-7842", type: "Deposit", amountCents: 120000, status: "Completed", at: stamp(0, 10, 14), note: "Play funds recorded in the admin preview." },
        { id: "TRX-104927", userId: "USR-6631", type: "Withdrawal", amountCents: 50000, status: "Pending", at: stamp(0, 9, 47), note: "Simulated withdrawal waiting for review." },
        { id: "TRX-104926", userId: "USR-4470", type: "Deposit", amountCents: 200000, status: "Completed", at: stamp(1, 16, 21), note: "Play funds recorded in the admin preview." },
        { id: "TRX-104925", userId: "USR-3395", type: "Admin action", amountCents: null, status: "Completed", at: stamp(1, 13, 36), note: "Level label updated in the preview." },
        { id: "TRX-104924", userId: "USR-7753", type: "Bonus", amountCents: 2500, status: "Completed", at: stamp(2, 11, 8), note: "Play-money task reward." },
      ],
      settings: settingsSeed(),
      savedSettings: settingsSeed(),
      setSelectedUser: (id) => set({ selectedUserId: id }),
      saveTask: (task) => set({ tasks: get().tasks.map((item) => (item.id === task.id ? { ...task, updatedAt: new Date().toISOString() } : item)) }),
      createTask: () => {
        const id = `task_${Date.now()}`;
        const task: AdminTask = {
          id,
          name: "New task",
          description: "Play-money task. It does not pay out outside this preview.",
          rewardType: "fixed",
          value: 5,
          status: "active",
          updatedAt: new Date().toISOString(),
        };
        set({ tasks: [task, ...get().tasks] });
        return id;
      },
      toggleTask: (id) =>
        set({
          tasks: get().tasks.map((task) =>
            task.id === id ? { ...task, status: task.status === "active" ? "inactive" : "active", updatedAt: new Date().toISOString() } : task,
          ),
        }),
      assign: (userId, rows) => set({ assignments: { ...get().assignments, [userId]: rows } }),
      setWithdrawalStatus: (id, status) => {
        const row = get().withdrawals.find((item) => item.id === id);
        set({ withdrawals: get().withdrawals.map((item) => (item.id === id ? { ...item, status } : item)) });
        if (row && status === "Completed" && row.status !== "Completed") {
          set({
            users: get().users.map((user) =>
              user.id === row.userId ? { ...user, withdrawableCents: Math.max(0, user.withdrawableCents - row.amountCents) } : user,
            ),
          });
          note(set, get, { userId: row.userId, type: "Withdrawal", amountCents: row.amountCents, status: "Completed", note: `${row.id} recorded in the simulation. No payout was sent.` });
        }
        if (row && status === "Rejected") {
          note(set, get, { userId: row.userId, type: "Withdrawal", amountCents: row.amountCents, status: "Rejected", note: `${row.id} rejected in the preview.` });
        }
      },
      setDepositStatus: (id, status) => {
        const deposit = get().deposits.find((row) => row.id === id);
        set({
          deposits: get().deposits.map((row) => (row.id === id ? { ...row, status } : row)),
          users:
            status === "Verified" && deposit && deposit.status !== "Verified"
              ? get().users.map((user) => (user.id === deposit.userId ? { ...user, tradingCents: user.tradingCents + deposit.amountCents } : user))
              : get().users,
        });
        if (deposit && status === "Verified" && deposit.status !== "Verified") {
          note(set, get, { userId: deposit.userId, type: "Deposit", amountCents: deposit.amountCents, status: "Completed", note: `${deposit.id} play funds added.` });
        }
      },
      adjustBalance: (userId, field, deltaCents) => {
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
          note: `${field === "tradingCents" ? "Trading" : "Withdrawable"} balance adjusted in the preview.`,
        });
      },
      setUserStatus: (userId, status) => {
        set({ users: get().users.map((user) => (user.id === userId ? { ...user, status } : user)) });
        note(set, get, { userId, type: "Admin action", amountCents: null, status: "Completed", note: `Status set to ${status}.` });
      },
      setUserVip: (userId, vip) => {
        set({ users: get().users.map((user) => (user.id === userId ? { ...user, vip } : user)) });
        note(set, get, { userId, type: "Admin action", amountCents: null, status: "Completed", note: `VIP set to ${vip}.` });
      },
      saveLevel: (level) => {
        set({ levels: get().levels.map((item) => (item.id === level.id ? level : item)) });
        note(set, get, { userId: "USR-7842", type: "Admin action", amountCents: null, status: "Completed", note: `Updated ${level.name} level settings.` });
      },
      updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
      saveSettings: () => set({ savedSettings: get().settings }),
      resetSettings: () => set({ settings: get().savedSettings }),
    }),
    { name: "tradebot-admin-v2" },
  ),
);

export function userById(users: AdminUser[], id: string) {
  return users.find((user) => user.id === id) ?? users[0];
}

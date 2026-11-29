import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AdminUser = {
  id: string;
  name: string;
  status: "Active" | "Paused";
  vip: "Gold" | "Silver" | "Member";
  tradingCents: number;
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
    ["task_invite", "Invite a Friend", "Refer someone and record a play-money reward when they join this preview.", "percentage", 5, "active", stamp(0, 10, 24)],
    ["task_profile", "Complete Profile", "Fill in the account details stored on this device.", "fixed", 5, "active", stamp(1, 16, 11)],
    ["task_login", "Daily Login", "Open the desk once today.", "fixed", 0.5, "active", stamp(2, 9, 37)],
    ["task_volume", "Trading Volume Task", "Reach a simulated volume target. No market order is placed.", "percentage", 2, "active", stamp(3, 15, 20)],
    ["task_deposit", "Make a Deposit", "Add play funds to the trading balance.", "fixed", 10, "active", stamp(4, 13, 16)],
    ["task_cycle", "Complete a Trading Cycle", "Finish one simulated cycle.", "fixed", 8, "inactive", stamp(5, 11, 9)],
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

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => ({
      users: [
        { id: "USR-7842", name: "James Okafor", status: "Active", vip: "Gold", tradingCents: 284000 },
        { id: "USR-6631", name: "Ada Ezekiel", status: "Active", vip: "Silver", tradingCents: 96000 },
        { id: "USR-4470", name: "Victor Imeh", status: "Active", vip: "Member", tradingCents: 150000 },
        { id: "USR-9910", name: "Mary Chukwu", status: "Paused", vip: "Gold", tradingCents: 42000 },
        { id: "USR-7714", name: "Daniel Yusuf", status: "Active", vip: "Member", tradingCents: 88000 },
      ],
      tasks: seedTasks(),
      selectedUserId: "USR-7842",
      assignments: {},
      withdrawals: [
        { id: "WTH-98241", userId: "USR-7842", amountCents: 120000, status: "Pending review", submittedAt: stamp(0, 10, 14) },
        { id: "WTH-98240", userId: "USR-6631", amountCents: 50000, status: "Recorded", submittedAt: stamp(0, 10, 2) },
        { id: "WTH-98239", userId: "USR-4470", amountCents: 200000, status: "Recorded", submittedAt: stamp(0, 9, 58) },
        { id: "WTH-98238", userId: "USR-9910", amountCents: 32000, status: "Completed", submittedAt: stamp(1, 18, 41) },
        { id: "WTH-98237", userId: "USR-7714", amountCents: 80000, status: "Completed", submittedAt: stamp(1, 16, 20) },
      ],
      deposits: [
        { id: "DEP-8801", userId: "USR-7842", amountCents: 120000, status: "Pending", submittedAt: stamp(0, 10, 14) },
        { id: "DEP-8800", userId: "USR-6631", amountCents: 50000, status: "Verified", submittedAt: stamp(1, 21, 47) },
        { id: "DEP-8799", userId: "USR-4470", amountCents: 200000, status: "Pending", submittedAt: stamp(1, 16, 21) },
        { id: "DEP-8798", userId: "USR-9910", amountCents: 32000, status: "Verified", submittedAt: stamp(2, 15, 19) },
        { id: "DEP-8797", userId: "USR-7714", amountCents: 80000, status: "Rejected", submittedAt: stamp(2, 11, 8) },
      ],
      audit: [
        { id: "TRX-104928", userId: "USR-7842", type: "Deposit", amountCents: 120000, status: "Completed", at: stamp(0, 10, 14), note: "Play funds recorded in the admin preview." },
        { id: "TRX-104927", userId: "USR-6631", type: "Withdrawal", amountCents: 50000, status: "Pending", at: stamp(0, 9, 47), note: "Simulated withdrawal waiting for review." },
        { id: "TRX-104926", userId: "USR-4470", type: "Deposit", amountCents: 200000, status: "Completed", at: stamp(1, 16, 21), note: "Play funds recorded in the admin preview." },
        { id: "TRX-104925", userId: "USR-9910", type: "Admin action", amountCents: null, status: "Completed", at: stamp(1, 13, 36), note: "Level label updated in the preview." },
        { id: "TRX-104924", userId: "USR-7714", type: "Bonus", amountCents: 5000, status: "Completed", at: stamp(2, 11, 8), note: "Referral bonus inside the simulation." },
      ],
      settings: settingsSeed(),
      savedSettings: settingsSeed(),
      setSelectedUser: (id) => set({ selectedUserId: id }),
      saveTask: (task) =>
        set({
          tasks: get().tasks.map((item) => (item.id === task.id ? { ...task, updatedAt: new Date().toISOString() } : item)),
        }),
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
            task.id === id
              ? { ...task, status: task.status === "active" ? "inactive" : "active", updatedAt: new Date().toISOString() }
              : task,
          ),
        }),
      assign: (userId, rows) => set({ assignments: { ...get().assignments, [userId]: rows } }),
      setWithdrawalStatus: (id, status) =>
        set({ withdrawals: get().withdrawals.map((row) => (row.id === id ? { ...row, status } : row)) }),
      setDepositStatus: (id, status) =>
        set({
          deposits: get().deposits.map((row) => (row.id === id ? { ...row, status } : row)),
          users:
            status === "Verified"
              ? get().users.map((user) => {
                  const deposit = get().deposits.find((row) => row.id === id);
                  if (!deposit || user.id !== deposit.userId || deposit.status === "Verified") return user;
                  return { ...user, tradingCents: user.tradingCents + deposit.amountCents };
                })
              : get().users,
        }),
      updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
      saveSettings: () => set({ savedSettings: get().settings }),
      resetSettings: () => set({ settings: get().savedSettings }),
    }),
    { name: "tradebot-admin-v1" },
  ),
);

export function userById(users: AdminUser[], id: string) {
  return users.find((user) => user.id === id) ?? users[0];
}

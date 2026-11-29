export const mockUser = {
  id: "user_123",
  name: "Alex Chen",
  email: "alex@example.com",
  level: 1,
  referralCode: "ALEX2026",
  totalReferrals: 3,
};

export const mockWallet = {
  withdrawable: 124.50,
  trading: 450.00,
  totalDeposited: 500.00,
};

export const mockLevels = [
  { id: 0, name: "Level 0", min: 0, max: 0, rate: 0.5, duration: 10, status: "active" },
  { id: 1, name: "Level 1", min: 20, max: 100, rate: 1.2, duration: 30, status: "available" },
  { id: 2, name: "Level 2", min: 100, max: 300, rate: 1.5, duration: 30, status: "locked" },
  { id: 3, name: "Level 3", min: 300, max: 1000, rate: 1.8, duration: 30, status: "locked" },
  { id: 4, name: "Level 4", min: 1000, max: 4000, rate: 2.1, duration: 30, status: "locked" },
  { id: 5, name: "Level 5", min: 4000, max: null, rate: 2.5, duration: 30, status: "locked" },
];

export const mockActiveCycle = {
  level: 1,
  amount: 80,
  startDate: "2026-11-25",
  endDate: "2026-12-25",
  dailyIncome: 0.96,
  nextReset: "2026-11-29T13:00:00Z",
};

export const mockTransactions = [
  { id: "1", type: "income", amount: 0.96, status: "completed", date: "2026-11-28", source: "Level 1 Cycle" },
  { id: "2", type: "deposit", amount: 500, status: "completed", date: "2026-11-20", source: "TRC20" },
  { id: "3", type: "referral", amount: 5.00, status: "completed", date: "2026-11-22", source: "Milestone" },
];

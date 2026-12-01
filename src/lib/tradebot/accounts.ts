import {
  findAccountFn,
  registerAccountFn,
  signInAccountFn,
  updatePasswordFn,
  type PublicAccount,
} from "./storage";

export type TradeAccount = PublicAccount & {
  password?: string;
};

const SESSION = "tradebot-session";

export function getSessionEmail(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(SESSION);
}

export function setSessionEmail(email: string | null) {
  if (typeof localStorage === "undefined") return;
  if (email) localStorage.setItem(SESSION, email.trim().toLowerCase());
  else localStorage.removeItem(SESSION);
}

export async function findAccount(email: string): Promise<boolean> {
  const res = await findAccountFn({ data: { email } });
  return res.exists;
}

export async function saveAccount(account: {
  first: string;
  last: string;
  email: string;
  password: string;
  referralCode?: string;
}) {
  const res = await registerAccountFn({ data: account });
  if (!res.ok) return { ok: false as const, error: res.error };
  setSessionEmail(res.account.email);
  return {
    ok: true as const,
    account: res.account,
    deskJson: res.deskJson,
    referralApplied: res.referralApplied,
  };
}

export async function signInAccount(email: string, password: string) {
  const res = await signInAccountFn({ data: { email, password } });
  if (!res.ok) return { ok: false as const, error: res.error };
  setSessionEmail(res.account.email);
  return { ok: true as const, account: res.account, deskJson: res.deskJson };
}

export async function updatePassword(email: string, password: string) {
  const res = await updatePasswordFn({ data: { email, password } });
  return res.ok;
}

export function clearAccountSession() {
  setSessionEmail(null);
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem("tradebot-desk-v2");
    localStorage.removeItem("tradebot-desk-v3");
  }
}

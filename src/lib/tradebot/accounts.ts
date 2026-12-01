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
let memorySessionEmail: string | null = null;

export function getSessionEmail(): string | null {
  if (typeof localStorage !== "undefined") {
    try {
      const stored = localStorage.getItem(SESSION);
      if (stored) {
        memorySessionEmail = stored;
        return stored;
      }
    } catch {
      /* fallback to in-memory session when storage is restricted */
    }
  }
  return memorySessionEmail;
}

export function setSessionEmail(email: string | null) {
  const normalized = email ? email.trim().toLowerCase() : null;
  memorySessionEmail = normalized;
  if (typeof localStorage !== "undefined") {
    try {
      if (normalized) localStorage.setItem(SESSION, normalized);
      else localStorage.removeItem(SESSION);
    } catch {
      /* ignore restricted storage errors */
    }
  }
}

export async function findAccount(email: string): Promise<boolean> {
  const res = await findAccountFn({ data: { email: email.trim() } });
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
  const res = await signInAccountFn({ data: { email: email.trim(), password } });
  if (!res.ok) return { ok: false as const, error: res.error };
  setSessionEmail(res.account.email);
  return { ok: true as const, account: res.account, deskJson: res.deskJson };
}

export async function updatePassword(email: string, password: string) {
  const res = await updatePasswordFn({ data: { email: email.trim(), password } });
  return res.ok;
}

export function clearAccountSession() {
  setSessionEmail(null);
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem("tradebot-desk-v2");
      localStorage.removeItem("tradebot-desk-v3");
    } catch {
      /* ignore restricted storage errors */
    }
  }
}

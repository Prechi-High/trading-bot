import {
  findAccountFn,
  registerAccountFn,
  signInAccountFn,
  updatePasswordFn,
  type PublicAccount,
} from "./storage";
import { clearSessionEmail, getSessionEmail, setSessionEmail } from "./session";

export { clearSessionEmail, getSessionEmail, setSessionEmail };

export type TradeAccount = PublicAccount & {
  password?: string;
};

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
  clearSessionEmail();
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem("tradebot-desk-v2");
      localStorage.removeItem("tradebot-desk-v3");
    } catch {
      /* ignore restricted storage errors */
    }
  }
}

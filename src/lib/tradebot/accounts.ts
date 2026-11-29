export type TradeAccount = {
  first: string;
  last: string;
  email: string;
  password: string;
};

const KEY = "tradebot-accounts";
const SESSION = "tradebot-session";

function read(): TradeAccount[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TradeAccount[]) : [];
  } catch {
    return [];
  }
}

function write(accounts: TradeAccount[]) {
  localStorage.setItem(KEY, JSON.stringify(accounts));
}

export function findAccount(email: string) {
  return read().find((account) => account.email.toLowerCase() === email.trim().toLowerCase());
}

export function saveAccount(account: TradeAccount) {
  const accounts = read().filter((item) => item.email.toLowerCase() !== account.email.toLowerCase());
  accounts.push({ ...account, email: account.email.trim() });
  write(accounts);
  localStorage.setItem(SESSION, account.email.trim());
}

export function signInAccount(email: string, password: string) {
  const account = findAccount(email);
  if (!account || account.password !== password) return null;
  localStorage.setItem(SESSION, account.email);
  return account;
}

export function updatePassword(email: string, password: string) {
  const account = findAccount(email);
  if (!account) return false;
  saveAccount({ ...account, password });
  return true;
}

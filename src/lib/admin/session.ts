const KEY = "tradebot-admin-session";

export const ADMIN_USERNAME = "admin";
export const ADMIN_PASSWORD = "admin";

export function isAdminAuthed() {
  return typeof window !== "undefined" && window.localStorage.getItem(KEY) === "1";
}

export function signInAdmin(username: string, password: string) {
  const ok = username.trim().toLowerCase() === ADMIN_USERNAME && password === ADMIN_PASSWORD;
  if (ok) window.localStorage.setItem(KEY, "1");
  return ok;
}

export function signOutAdmin() {
  window.localStorage.removeItem(KEY);
}

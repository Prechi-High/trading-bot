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

export function clearSessionEmail() {
  setSessionEmail(null);
}

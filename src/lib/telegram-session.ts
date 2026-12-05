import { getCookie, setCookie } from "@tanstack/react-start/server";
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const TELEGRAM_SESSION_COOKIE = "__Host-telegram-session";
export const TELEGRAM_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function sessionSecret() {
  const secret = process.env.TELEGRAM_SESSION_SECRET?.trim() || process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) throw new Error("Telegram session secret is not configured.");
  return secret;
}

function signSession(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function createTelegramSession(email: string, telegramUserId: string) {
  const payload = Buffer.from(JSON.stringify({
    email,
    telegramUserId,
    iat: Math.floor(Date.now() / 1000),
    nonce: randomBytes(8).toString("hex"),
  })).toString("base64url");
  return payload + "." + signSession(payload);
}

export function setTelegramSession(email: string, telegramUserId: string) {
  setCookie(TELEGRAM_SESSION_COOKIE, createTelegramSession(email, telegramUserId), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: TELEGRAM_SESSION_MAX_AGE,
  });
}

export function readTelegramSession() {
  const raw = getCookie(TELEGRAM_SESSION_COOKIE);
  if (!raw) return null;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;
  const expected = signSession(payload);
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: string;
      telegramUserId?: string;
      iat?: number;
    };
    if (!parsed.email || !parsed.telegramUserId || !parsed.iat) return null;
    if (Math.floor(Date.now() / 1000) - parsed.iat > TELEGRAM_SESSION_MAX_AGE) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function resolveTelegramOwnerKey(requestedOwnerKey: string) {
  return readTelegramSession()?.email?.trim().toLowerCase() || requestedOwnerKey.trim().toLowerCase();
}

export function getTelegramEncryptionKey() {
  return createHash("sha256").update(sessionSecret()).digest();
}

import { getCookie, setCookie } from "@tanstack/react-start/server";
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const TELEGRAM_SESSION_COOKIE = "__Host-telegram-session";
export const TELEGRAM_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function sessionSecret() {
  const secret =
    process.env.TELEGRAM_SESSION_SECRET?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.DATABASE_URL?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("Telegram session secret is not configured. Set TELEGRAM_SESSION_SECRET on the server.");
  }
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

export async function resolveTelegramOwnerKey(requestedOwnerKey: string) {
  const databaseUrl = process.env.DATABASE_URL?.trim() || "";
  const telegramSession = readTelegramSession();
  if (telegramSession?.email) return telegramSession.email.trim().toLowerCase();

  const { getSupabaseAdmin } = await import("@/lib/supabase.server");
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("tradebot_platform_config")
      .select("web_access_enabled")
      .eq("id", "default")
      .maybeSingle<{ web_access_enabled: boolean }>();
    if (data?.web_access_enabled === false) {
      throw new Error("This application is currently available only inside the Telegram Mini App.");
    }
    return requestedOwnerKey.trim().toLowerCase();
  }

  if (databaseUrl) {
    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString: databaseUrl,
      ...( /localhost|127\\.0\\.1/.test(databaseUrl) || /sslmode=disable/i.test(databaseUrl)
        ? {}
        : { ssl: { rejectUnauthorized: false } }),
    });
    try {
      const result = await pool.query<{ web_access_enabled: boolean }>(
        "select web_access_enabled from tradebot_platform_config where id = $1 limit 1",
        ["default"],
      );
      if (result.rows[0]?.web_access_enabled === false) {
        throw new Error("This application is currently available only inside the Telegram Mini App.");
      }
    } finally {
      await pool.end();
    }
  }

  return requestedOwnerKey.trim().toLowerCase();
}

export function getTelegramEncryptionKey() {
  return createHash("sha256").update(sessionSecret()).digest();
}

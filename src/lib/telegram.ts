import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase.server";
import { registerAccountFn, loadDeskStateFn } from "@/lib/tradebot/storage";

const TELEGRAM_SESSION_COOKIE = "__Host-telegram-session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const INIT_DATA_MAX_AGE = 60 * 60 * 24;

type TelegramUser = {
  id: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
  is_premium?: boolean;
};

type TelegramInit = {
  user: TelegramUser;
  authDate: number;
  startParam?: string;
};

type PlatformConfig = {
  web_access_enabled: boolean;
  telegram_enabled: boolean;
  bot_username: string | null;
  mini_app_url: string | null;
  menu_button_text: string;
  bot_token_encrypted: string | null;
};

function sessionSecret() {
  const secret = process.env.TELEGRAM_SESSION_SECRET?.trim() || process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("Telegram session secret is not configured.");
  }
  return secret;
}

function encryptSecret(value: string) {
  const key = createHash("sha256").update(sessionSecret()).digest();
  const iv = randomBytes(12);
  const cipher = require("node:crypto").createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((item) => item.toString("base64url")).join(".");
}

function decryptSecret(value: string) {
  const [ivRaw, tagRaw, encryptedRaw] = value.split(".");
  if (!ivRaw || !tagRaw || !encryptedRaw) throw new Error("Invalid encrypted Telegram token.");
  const key = createHash("sha256").update(sessionSecret()).digest();
  const crypto = require("node:crypto");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivRaw, "base64url"));
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedRaw, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function signSession(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function createSession(email: string, telegramUserId: string) {
  const payload = Buffer.from(JSON.stringify({ email, telegramUserId, iat: Math.floor(Date.now() / 1000) })).toString("base64url");
  return payload + "." + signSession(payload);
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
    if (Math.floor(Date.now() / 1000) - parsed.iat > SESSION_MAX_AGE) return null;
    return parsed;
  } catch {
    return null;
  }
}

function validateTelegramInitData(raw: string, botToken: string): TelegramInit {
  const params = new URLSearchParams(raw);
  const receivedHash = params.get("hash");
  const authDate = Number(params.get("auth_date") || 0);
  const userRaw = params.get("user");
  if (!receivedHash || !authDate || !userRaw) throw new Error("Telegram authorization data is incomplete.");

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - authDate) > INIT_DATA_MAX_AGE) {
    throw new Error("Telegram authorization data has expired. Reopen the Mini App.");
  }

  const checkString = Array.from(params.entries())
    .filter(([key]) => key !== "hash" && key !== "signature")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => key + "=" + value)
    .join("\\n");

  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHash = createHmac("sha256", secretKey).update(checkString).digest("hex");
  if (receivedHash.length !== expectedHash.length || !timingSafeEqual(Buffer.from(receivedHash), Buffer.from(expectedHash))) {
    throw new Error("Telegram authorization could not be verified.");
  }

  let user: TelegramUser;
  try {
    user = JSON.parse(userRaw) as TelegramUser;
  } catch {
    throw new Error("Telegram user data is invalid.");
  }
  if (!user?.id) throw new Error("Telegram user identity is missing.");

  return {
    user,
    authDate,
    startParam: params.get("start_param") || undefined,
  };
}

async function getConfig(): Promise<PlatformConfig> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("tradebot_platform_config")
      .select("web_access_enabled, telegram_enabled, bot_username, mini_app_url, menu_button_text, bot_token_encrypted")
      .eq("id", "default")
      .maybeSingle<PlatformConfig>();
    if (error) throw new Error(error.message);
    return data ?? {
      web_access_enabled: true,
      telegram_enabled: false,
      bot_username: null,
      mini_app_url: null,
      menu_button_text: "Open Ally Invest",
      bot_token_encrypted: null,
    };
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    return {
      web_access_enabled: true,
      telegram_enabled: false,
      bot_username: null,
      mini_app_url: null,
      menu_button_text: "Open Ally Invest",
      bot_token_encrypted: null,
    };
  }

  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  try {
    const rows = await pool.query<PlatformConfig>(
      "select web_access_enabled, telegram_enabled, bot_username, mini_app_url, menu_button_text, bot_token_encrypted from tradebot_platform_config where id = $1 limit 1",
      ["default"],
    );
    return rows.rows[0] ?? {
      web_access_enabled: true,
      telegram_enabled: false,
      bot_username: null,
      mini_app_url: null,
      menu_button_text: "Open Ally Invest",
      bot_token_encrypted: null,
    };
  } finally {
    await pool.end();
  }
}

async function saveConfig(patch: Partial<PlatformConfig>) {
  const current = await getConfig();
  const next = { ...current, ...patch };
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from("tradebot_platform_config")
      .upsert({ id: "default", ...next, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return;
  }
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error("Authoritative database is unavailable.");
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  try {
    await pool.query(
      `insert into tradebot_platform_config (id, web_access_enabled, telegram_enabled, bot_username, mini_app_url, menu_button_text, bot_token_encrypted, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,now())
       on conflict (id) do update set web_access_enabled=excluded.web_access_enabled, telegram_enabled=excluded.telegram_enabled, bot_username=excluded.bot_username, mini_app_url=excluded.mini_app_url, menu_button_text=excluded.menu_button_text, bot_token_encrypted=coalesce(excluded.bot_token_encrypted, tradebot_platform_config.bot_token_encrypted), updated_at=now()`,
      ["default", next.web_access_enabled, next.telegram_enabled, next.bot_username, next.mini_app_url, next.menu_button_text, next.bot_token_encrypted],
    );
  } finally {
    await pool.end();
  }
}

async function upsertTelegramUser(input: TelegramInit) {
  const id = String(input.user.id);
  const first = (input.user.first_name || "Telegram").trim();
  const last = (input.user.last_name || "").trim();
  const name = [first, last].filter(Boolean).join(" ");
  const syntheticEmail = `tg_${id}@telegram.local`;
  const now = new Date().toISOString();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data: mapped } = await supabase
      .from("tradebot_telegram_users")
      .select("account_email")
      .eq("telegram_user_id", id)
      .maybeSingle<{ account_email: string }>();

    let email = mapped?.account_email;
    let deskJson = "";
    if (!email) {
      const password = randomBytes(32).toString("base64url") + "Aa1!";
      const result = await registerAccountFn({
        data: { first, last, email: syntheticEmail, password, referralCode: input.startParam },
      });
      if (!result.ok) {
        if (!/already exists/i.test(result.error)) throw new Error(result.error);
        const existing = await loadDeskStateFn({ data: { ownerKey: syntheticEmail } });
        email = syntheticEmail;
        deskJson = existing.json || "";
      } else {
        email = result.account.email;
        deskJson = result.deskJson;
      }
    } else {
      const existing = await loadDeskStateFn({ data: { ownerKey: email } });
      deskJson = existing.json || "";
    }

    const { error } = await supabase.from("tradebot_telegram_users").upsert({
      telegram_user_id: id,
      account_email: email,
      username: input.user.username || null,
      first_name: first,
      last_name: last,
      photo_url: input.user.photo_url || null,
      language_code: input.user.language_code || null,
      is_premium: Boolean(input.user.is_premium),
      allows_write_to_pm: false,
      updated_at: now,
      last_auth_at: new Date(input.authDate * 1000).toISOString(),
    }, { onConflict: "telegram_user_id" });
    if (error) throw new Error(error.message);

    return { email, deskJson, publicId: id, username: input.user.username || null, name };
  }

  throw new Error("Telegram integration requires the authoritative Supabase database.");
}

export const getTelegramPlatformStatusFn = createServerFn({ method: "GET" })
  .handler(async () => {
    const config = await getConfig();
    return {
      webAccessEnabled: config.web_access_enabled,
      telegramEnabled: config.telegram_enabled,
      configured: Boolean(config.bot_token_encrypted && config.bot_username),
      botUsername: config.bot_username,
      miniAppUrl: config.mini_app_url,
      menuButtonText: config.menu_button_text,
      telegramSession: readTelegramSession()?.telegramUserId ?? null,
    };
  });

export const saveTelegramPlatformConfigFn = createServerFn({ method: "POST" })
  .validator((input: { webAccessEnabled: boolean; miniAppUrl: string; menuButtonText: string; botToken?: string }) => input)
  .handler(async ({ data }) => {
    const patch: Partial<PlatformConfig> = {
      web_access_enabled: Boolean(data.webAccessEnabled),
      mini_app_url: data.miniAppUrl.trim(),
      menu_button_text: data.menuButtonText.trim().slice(0, 64) || "Open Ally Invest",
    };

    if (data.botToken?.trim()) {
      const token = data.botToken.trim();
      const response = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/getMe`);
      const body = await response.json() as { ok?: boolean; description?: string; result?: { username?: string } };
      if (!response.ok || !body.ok || !body.result?.username) {
        return { ok: false as const, error: body.description || "Telegram bot token could not be verified." };
      }
      patch.bot_username = body.result.username;
      patch.bot_token_encrypted = encryptSecret(token);
    }

    await saveConfig(patch);
    return { ok: true as const, botUsername: patch.bot_username ?? null };
  });

export const activateTelegramMiniAppFn = createServerFn({ method: "POST" })
  .validator((input: { miniAppUrl: string; menuButtonText: string }) => input)
  .handler(async ({ data }) => {
    const config = await getConfig();
    if (!config.bot_token_encrypted || !config.bot_username) {
      return { ok: false as const, error: "Save a valid Telegram bot token first." };
    }
    const url = data.miniAppUrl.trim();
    if (!/^https:\/\//i.test(url)) {
      return { ok: false as const, error: "Telegram Mini Apps require an HTTPS URL." };
    }

    const token = decryptSecret(config.bot_token_encrypted);
    const response = await fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        menu_button: {
          type: "web_app",
          text: data.menuButtonText.trim().slice(0, 64) || "Open Ally Invest",
          web_app: { url },
        },
      }),
    });
    const body = await response.json() as { ok?: boolean; description?: string };
    if (!response.ok || !body.ok) {
      return { ok: false as const, error: body.description || "Telegram rejected the Mini App configuration." };
    }

    await saveConfig({
      mini_app_url: url,
      menu_button_text: data.menuButtonText.trim().slice(0, 64) || "Open Ally Invest",
      telegram_enabled: true,
    });
    return { ok: true as const, botUsername: config.bot_username };
  });

export const bootstrapTelegramFn = createServerFn({ method: "POST" })
  .validator((input: { initData: string }) => input)
  .handler(async ({ data }) => {
    const config = await getConfig();
    if (!config.telegram_enabled || !config.bot_token_encrypted) {
      return { ok: false as const, error: "Telegram Mini App access is not active." };
    }
    if (!data.initData.trim()) {
      return { ok: false as const, error: "Telegram initialization data is missing." };
    }

    const token = decryptSecret(config.bot_token_encrypted);
    let init: TelegramInit;
    try {
      init = validateTelegramInitData(data.initData, token);
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "Telegram authorization failed." };
    }

    const account = await upsertTelegramUser(init);
    setCookie(TELEGRAM_SESSION_COOKIE, createSession(account.email, account.publicId), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });

    return {
      ok: true as const,
      email: account.email,
      publicId: account.publicId,
      username: account.username,
      name: account.name,
      deskJson: account.deskJson,
    };
  });

export async function resolveTelegramOwnerKey(requestedOwnerKey: string) {
  const session = readTelegramSession();
  if (session?.email) return session.email.trim().toLowerCase();
  return requestedOwnerKey.trim().toLowerCase();
}

export async function isTelegramSessionActive() {
  return Boolean(readTelegramSession());
}

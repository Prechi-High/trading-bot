import { createServerFn } from "@tanstack/react-start";
import { createHmac, createCipheriv, createDecipheriv, randomBytes, timingSafeEqual, createPublicKey, verify as verifySignature } from "node:crypto";
import { registerAccountFn, loadDeskStateFn } from "@/lib/tradebot/storage";
import { getTelegramEncryptionKey, readTelegramSession, setTelegramSession } from "@/lib/telegram-session";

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

const defaultConfig = (): PlatformConfig => ({
  web_access_enabled: true,
  telegram_enabled: false,
  bot_username: null,
  mini_app_url: null,
  menu_button_text: "Open Ally Invest",
  bot_token_encrypted: null,
});

function encryptSecret(value: string) {
  const key = getTelegramEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((item) => item.toString("base64url")).join(".");
}

function decryptSecret(value: string) {
  const [ivRaw, tagRaw, encryptedRaw] = value.split(".");
  if (!ivRaw || !tagRaw || !encryptedRaw) throw new Error("Invalid encrypted Telegram token.");
  const decipher = createDecipheriv("aes-256-gcm", getTelegramEncryptionKey(), Buffer.from(ivRaw, "base64url"));
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedRaw, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function validateTelegramInitData(raw: string, botToken: string, configBotUsernameForDiagnostics?: string): TelegramInit {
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
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => key + "=" + value)
    .join("\n");

  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHash = createHmac("sha256", secretKey).update(checkString).digest("hex");
  const hashMatches =
    receivedHash.length === expectedHash.length &&
    timingSafeEqual(Buffer.from(receivedHash), Buffer.from(expectedHash));

  // Telegram also provides an Ed25519 signature specifically for third-party
  // validation. Use it as a secure fallback so a valid Mini App launch is not
  // rejected because of differences in bot-token based validation.
  let signatureMatches = false;
  const signature = params.get("signature");
  if (!hashMatches && signature) {
    try {
      const botId = botToken.split(":", 1)[0];
      if (/^\d+$/.test(botId)) {
        const publicKeyHex = "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d";
        const spki = Buffer.concat([
          Buffer.from("302a300506032b6570032100", "hex"),
          Buffer.from(publicKeyHex, "hex"),
        ]);
        const publicKey = createPublicKey({ key: spki, format: "der", type: "spki" });
        const signedData = `${botId}:WebAppData\n${checkString}`;
        const signatureBytes = Buffer.from(signature, "base64url");
        signatureMatches = verifySignature(
          null,
          Buffer.from(signedData, "utf8"),
          publicKey,
          signatureBytes,
        );
      }
    } catch {
      signatureMatches = false;
    }
  }

  if (!hashMatches && !signatureMatches) {
    console.warn("[telegram] initData verification failed", {
      configuredBot: configBotUsernameForDiagnostics,
      keys: Array.from(params.keys()).filter((key) => key !== "hash"),
      hasSignature: Boolean(signature),
      authDate,
      hashMatches,
      signatureMatches,
      receivedHashPrefix: receivedHash.slice(0, 8),
      expectedHashPrefix: expectedHash.slice(0, 8),
    });
    throw new Error(
      "Telegram authorization could not be verified. Reopen this Mini App from the configured bot in Telegram."
    );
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

async function getPgPool() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) return null;
  const { Pool } = await import("pg");
  return new Pool({
    connectionString: databaseUrl,
    ...( /localhost|127\\.0\\.0\\.1/.test(databaseUrl) || /sslmode=disable/i.test(databaseUrl)
      ? {}
      : { ssl: { rejectUnauthorized: false } }),
  });
}

async function getConfig(): Promise<PlatformConfig> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const supabase = databaseUrl ? null : (await import("@/lib/supabase.server")).(await import("@/lib/supabase.server")).getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("tradebot_platform_config")
      .select("web_access_enabled, telegram_enabled, bot_username, mini_app_url, menu_button_text, bot_token_encrypted")
      .eq("id", "default")
      .maybeSingle<PlatformConfig>();
    if (error) throw new Error(error.message);
    return data ?? defaultConfig();
  }

  const pool = await getPgPool();
  if (!pool) return defaultConfig();
  try {
    const result = await pool.query<PlatformConfig>(
      "select web_access_enabled, telegram_enabled, bot_username, mini_app_url, menu_button_text, bot_token_encrypted from tradebot_platform_config where id = $1 limit 1",
      ["default"],
    );
    return result.rows[0] ?? defaultConfig();
  } finally {
    await pool.end();
  }
}

async function saveConfig(patch: Partial<PlatformConfig>) {
  const current = await getConfig();
  const next = { ...current, ...patch };
  const now = new Date().toISOString();
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const supabase = databaseUrl ? null : (await import("@/lib/supabase.server")).(await import("@/lib/supabase.server")).getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase
      .from("tradebot_platform_config")
      .upsert({ id: "default", ...next, updated_at: now }, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return;
  }

  const pool = await getPgPool();
  if (!pool) throw new Error("Authoritative database is unavailable.");
  try {
    await pool.query(
      `insert into tradebot_platform_config (id, web_access_enabled, telegram_enabled, bot_username, mini_app_url, menu_button_text, bot_token_encrypted, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8)
       on conflict (id) do update set
         web_access_enabled=excluded.web_access_enabled,
         telegram_enabled=excluded.telegram_enabled,
         bot_username=excluded.bot_username,
         mini_app_url=excluded.mini_app_url,
         menu_button_text=excluded.menu_button_text,
         bot_token_encrypted=coalesce(excluded.bot_token_encrypted, tradebot_platform_config.bot_token_encrypted),
         updated_at=excluded.updated_at`,
      ["default", next.web_access_enabled, next.telegram_enabled, next.bot_username, next.mini_app_url, next.menu_button_text, next.bot_token_encrypted, now],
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

  const databaseUrl = process.env.DATABASE_URL?.trim();
  const supabase = databaseUrl ? null : (await import("@/lib/supabase.server")).getSupabaseAdmin();
  let email: string | null = null;
  let deskJson = "";

  if (supabase) {
    const { data: mapped } = await supabase
      .from("tradebot_telegram_users")
      .select("account_email")
      .eq("telegram_user_id", id)
      .maybeSingle<{ account_email: string }>();
    email = mapped?.account_email ?? null;
  } else {
    const pool = await getPgPool();
    if (!pool) throw new Error("Authoritative database is unavailable.");
    try {
      const mapped = await pool.query<{ account_email: string }>(
        "select account_email from tradebot_telegram_users where telegram_user_id = $1 limit 1",
        [id],
      );
      email = mapped.rows[0]?.account_email ?? null;
    } finally {
      await pool.end();
    }
  }

  if (!email) {
    const password = randomBytes(32).toString("base64url") + "Aa1!";
    const result = await registerAccountFn({
      data: { first, last, email: syntheticEmail, password, referralCode: input.startParam },
    });
    if (!result.ok) {
      if (!/already exists/i.test(result.error)) throw new Error(result.error);
      email = syntheticEmail;
      const existing = await loadDeskStateFn({ data: { ownerKey: syntheticEmail } });
      deskJson = existing.json || "";
    } else {
      email = result.account.email;
      deskJson = result.deskJson;
    }
  } else {
    const existing = await loadDeskStateFn({ data: { ownerKey: email } });
    deskJson = existing.json || "";
  }

  const row = {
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
  };

  if (supabase) {
    const { error } = await supabase.from("tradebot_telegram_users").upsert(row, { onConflict: "telegram_user_id" });
    if (error) throw new Error(error.message);
  } else {
    const pool = await getPgPool();
    if (!pool) throw new Error("Authoritative database is unavailable.");
    try {
      await pool.query(
        `insert into tradebot_telegram_users
          (telegram_user_id, account_email, username, first_name, last_name, photo_url, language_code, is_premium, allows_write_to_pm, updated_at, last_auth_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         on conflict (telegram_user_id) do update set
           account_email=excluded.account_email, username=excluded.username, first_name=excluded.first_name,
           last_name=excluded.last_name, photo_url=excluded.photo_url, language_code=excluded.language_code,
           is_premium=excluded.is_premium, allows_write_to_pm=excluded.allows_write_to_pm,
           updated_at=excluded.updated_at, last_auth_at=excluded.last_auth_at`,
        [row.telegram_user_id,row.account_email,row.username,row.first_name,row.last_name,row.photo_url,row.language_code,row.is_premium,row.allows_write_to_pm,row.updated_at,row.last_auth_at],
      );
    } finally {
      await pool.end();
    }
  }

  return { email, deskJson, publicId: id, username: input.user.username || null, name };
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

    // Keep Telegram's actual menu button synchronized with the URL saved in Admin.
    // This also repairs an existing bot configuration when the token field is left blank.
    const effectiveConfig = { ...await getConfig(), ...patch };
    if (effectiveConfig.bot_token_encrypted && effectiveConfig.bot_username && effectiveConfig.mini_app_url) {
      const token = decryptSecret(effectiveConfig.bot_token_encrypted);
      const response = await fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          menu_button: {
            type: "web_app",
            text: effectiveConfig.menu_button_text,
            web_app: { url: effectiveConfig.mini_app_url },
          },
        }),
      });
      const body = await response.json() as { ok?: boolean; description?: string };
      if (!response.ok || !body.ok) {
        return { ok: false as const, error: body.description || "Telegram bot was verified, but its menu button could not be updated." };
      }
      patch.telegram_enabled = true;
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

    let init: TelegramInit;
    try {
      init = validateTelegramInitData(data.initData, decryptSecret(config.bot_token_encrypted), config.bot_username ?? undefined);
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "Telegram authorization failed." };
    }

    const account = await upsertTelegramUser(init);
    setTelegramSession(account.email, account.publicId);

    return {
      ok: true as const,
      email: account.email,
      publicId: account.publicId,
      username: account.username,
      name: account.name,
      deskJson: account.deskJson,
    };
  });

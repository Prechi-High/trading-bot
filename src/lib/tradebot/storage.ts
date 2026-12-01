import { createServerFn } from "@tanstack/react-start";
import { REFERRAL_SIGNUP_BONUS_CENTS, type Cycle, type LedgerEntry, type LevelId, type Referral } from "@/lib/desk/model";

export type PublicAccount = {
  first: string;
  last: string;
  email: string;
};

type StoredDeskData = {
  profile: {
    name: string;
    email: string;
    code: string;
  };
  withdrawableCents: number;
  tradingCents: number;
  unlockedThrough: LevelId;
  cycle: Cycle | null;
  ledger: LedgerEntry[];
  referrals: Referral[];
  milestoneClaimed: boolean;
  bonusTradeClaimed?: boolean;
  accrualCents: number;
  depositTaskCents: number;
  completedTaskIds?: string[];
  checkedInDate?: string | null;
  joinedAt?: string;
  status?: "Active" | "Inactive" | "Blocked";
  vipOverride?: string;
};

type FallbackSql = {
  <T = Record<string, unknown>>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T[]>;
};

const globalFallback = globalThis as typeof globalThis & {
  __tradebotPglite__?: Promise<FallbackSql>;
};

async function getFallbackSql(): Promise<FallbackSql> {
  globalFallback.__tradebotPglite__ ??= (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    await pg.waitReady;
    await pg.exec(`
      CREATE TABLE IF NOT EXISTS tradebot_accounts (
        email TEXT PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        referral_code TEXT,
        referred_by TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS tradebot_desk_states (
        owner_key TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS tradebot_admin_states (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS tradebot_transactions (
        id TEXT PRIMARY KEY,
        owner_email TEXT NOT NULL REFERENCES tradebot_accounts(email) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        amount_cents BIGINT NOT NULL,
        status TEXT NOT NULL,
        source TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS tradebot_referrals (
        id TEXT PRIMARY KEY,
        referrer_email TEXT NOT NULL REFERENCES tradebot_accounts(email) ON DELETE CASCADE,
        referred_email TEXT NOT NULL REFERENCES tradebot_accounts(email) ON DELETE CASCADE,
        referred_name TEXT NOT NULL,
        referral_code TEXT NOT NULL,
        reward_cents BIGINT NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS tradebot_support_tickets (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    return async <T = Record<string, unknown>>(
      strings: TemplateStringsArray,
      ...values: unknown[]
    ): Promise<T[]> => {
      let text = strings[0];
      for (let i = 0; i < values.length; i += 1) {
        text += `$${i + 1}${strings[i + 1]}`;
      }
      const res = await pg.query<T>(text, values);
      return res.rows;
    };
  })().catch((err) => {
    globalFallback.__tradebotPglite__ = undefined;
    throw err;
  });
  return globalFallback.__tradebotPglite__;
}

async function hashPassword(password: string): Promise<string> {
  const { randomBytes, scryptSync } = await import("node:crypto");
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const { scryptSync, timingSafeEqual } = await import("node:crypto");
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return timingSafeEqual(derived, keyBuf);
}

async function stableUserId(email: string): Promise<string> {
  const { createHash } = await import("node:crypto");
  const digest = createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 6).toUpperCase();
  return `USR-${digest}`;
}

function makeReferralCode(name: string): string {
  const base = (name.split(" ")[0] || "TRD").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) || "TRD";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${base}${suffix}`;
}

function buildFreshDeskData(name: string, email: string, joinedAt = new Date().toISOString()): StoredDeskData {
  return {
    profile: {
      name: name.trim() || "Trader",
      email: email.trim().toLowerCase(),
      code: makeReferralCode(name),
    },
    withdrawableCents: 0,
    tradingCents: 0,
    unlockedThrough: 0,
    cycle: null,
    ledger: [],
    referrals: [],
    milestoneClaimed: false,
    bonusTradeClaimed: false,
    accrualCents: 0,
    depositTaskCents: 0,
    completedTaskIds: [],
    checkedInDate: null,
    joinedAt,
    status: "Active",
  };
}

function isMissingTableError(code?: string, message?: string): boolean {
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    Boolean(message && /does not exist|schema cache/i.test(message))
  );
}



function isMissingColumnError(code?: string, message?: string): boolean {
  return (
    code === "42703" ||
    code === "PGRST204" ||
    Boolean(message && /column .* does not exist|could not find the .* column/i.test(message))
  );
}



async function syncLedgerTransactionsSupabase(
  supabase: NonNullable<ReturnType<Awaited<typeof import("@/lib/supabase.server")>["getSupabaseAdmin"]>>,
  ownerEmail: string,
  ledger: unknown,
) {
  if (!Array.isArray(ledger) || ledger.length === 0) return;
  const rows = ledger
    .filter(
      (item): item is LedgerEntry =>
        Boolean(item && typeof item === "object" && typeof (item as LedgerEntry).id === "string"),
    )
    .slice(0, 50)
    .map((item) => ({
      id: item.id,
      owner_email: ownerEmail,
      kind: item.kind,
      amount_cents: Math.trunc(item.amountCents),
      status: item.status,
      source: item.source,
      created_at: item.createdAt,
    }));
  if (rows.length === 0) return;
  const { error } = await supabase
    .from("tradebot_transactions")
    .upsert(rows, { onConflict: "id" });
  if (error && !isMissingTableError(error.code, error.message)) {
    // Non-fatal mirror sync
  }
}

async function syncLedgerTransactionsFallback(
  sql: FallbackSql,
  ownerEmail: string,
  ledger: unknown,
) {
  if (!Array.isArray(ledger) || ledger.length === 0) return;
  for (const item of ledger.slice(0, 50)) {
    if (!item || typeof item !== "object" || typeof (item as LedgerEntry).id !== "string") continue;
    const entry = item as LedgerEntry;
    await sql`
      INSERT INTO tradebot_transactions (id, owner_email, kind, amount_cents, status, source, created_at)
      VALUES (${entry.id}, ${ownerEmail}, ${entry.kind}, ${Math.trunc(entry.amountCents)}, ${entry.status}, ${entry.source}, ${entry.createdAt})
      ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, amount_cents = EXCLUDED.amount_cents
    `;
  }
}

function parseJsonData<T>(raw: unknown): T | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  return raw as T;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const VIP_BY_LEVEL = ["Starter", "Silver", "Gold", "VIP", "Elite", "Platinum"] as const;

export const registerAccountFn = createServerFn({ method: "POST" })
  .validator(
    (input: { first: string; last: string; email: string; password: string; referralCode?: string }) => input,
  )
  .handler(
    async ({
      data,
    }): Promise<
      | { ok: true; account: PublicAccount; deskJson: string; referralApplied: boolean }
      | { ok: false; error: string }
    > => {
      const email = data.email.trim().toLowerCase();
      const first = data.first.trim();
      const last = data.last.trim();
      const refCode = (data.referralCode ?? "").trim().toUpperCase();
      if (!email || !email.includes("@") || !first || !last || data.password.length < 8) {
        return { ok: false, error: "Please complete all required fields." };
      }

      const passwordHash = await hashPassword(data.password);
      const now = new Date().toISOString();
      const fullName = `${first} ${last}`.trim();
      const freshDesk = buildFreshDeskData(fullName, email, now);
      const { getSupabaseAdmin } = await import("@/lib/supabase.server");
      const supabase = getSupabaseAdmin();

      if (supabase) {
        const { data: existing, error: existErr } = await supabase
          .from("tradebot_accounts")
          .select("email")
          .eq("email", email)
          .maybeSingle<{ email: string }>();

        if (existErr && existErr.code && existErr.code !== "PGRST205" && existErr.code !== "42P01") {
          return { ok: false, error: "Could not reach Supabase." };
        }

        if (existing) {
          return { ok: false, error: "An account with this email already exists." };
        }

        let { error: insertErr } = await supabase.from("tradebot_accounts").insert({
          email,
          first_name: first,
          last_name: last,
          password_hash: passwordHash,
          referral_code: freshDesk.profile.code,
          referred_by: refCode || null,
          created_at: now,
          updated_at: now,
        });

        if (insertErr && isMissingColumnError(insertErr.code, insertErr.message)) {
          ({ error: insertErr } = await supabase.from("tradebot_accounts").insert({
            email,
            first_name: first,
            last_name: last,
            password_hash: passwordHash,
            created_at: now,
            updated_at: now,
          }));
        }

        if (insertErr) {
          return { ok: false, error: "Could not create account in Supabase." };
        }

        const { error: deskUpsertErr } = await supabase.from("tradebot_desk_states").upsert(
          {
            owner_key: email,
            data: freshDesk,
            updated_at: now,
          },
          { onConflict: "owner_key" },
        );
        if (deskUpsertErr) {
          if (!isMissingTableError(deskUpsertErr.code, deskUpsertErr.message)) {
            return { ok: false, error: "Could not initialize user state in Supabase." };
          }
          // Fall through to fallback SQL if table is missing
        } else {
          // If successful in Supabase, return success
          let referralApplied = false;
          if (refCode) {
            let matchedOwnerKey: string | null = null;
            let matchedDesk: StoredDeskData | null = null;

            const { data: matchedAcc } = await supabase
              .from("tradebot_accounts")
              .select("email")
              .eq("referral_code", refCode)
              .neq("email", email)
              .maybeSingle<{ email: string }>();

            if (matchedAcc?.email) {
              const { data: deskRow } = await supabase
                .from("tradebot_desk_states")
                .select("owner_key, data")
                .eq("owner_key", matchedAcc.email)
                .maybeSingle<{ owner_key: string; data: unknown }>();
              const parsed = parseJsonData<StoredDeskData>(deskRow?.data);
              if (parsed) {
                matchedOwnerKey = deskRow!.owner_key;
                matchedDesk = parsed;
              }
            }

            if (!matchedDesk) {
              const { data: allDesks } = await supabase
                .from("tradebot_desk_states")
                .select("owner_key, data");
              if (Array.isArray(allDesks)) {
                for (const row of allDesks as Array<{ owner_key: string; data: unknown }>) {
                  if (row.owner_key === email) continue;
                  const parsed = parseJsonData<StoredDeskData>(row.data);
                  if (parsed?.profile?.code?.toUpperCase() === refCode) {
                    matchedOwnerKey = row.owner_key;
                    matchedDesk = parsed;
                    break;
                  }
                }
              }
            }

            if (matchedOwnerKey && matchedDesk) {
              const refId = `ref_${Date.now().toString(36)}`;
              const updatedReferrals: Referral[] = [
                ...(Array.isArray(matchedDesk.referrals) ? matchedDesk.referrals : []),
                {
                  id: refId,
                  name: fullName,
                  email,
                  joinedAt: now,
                  rewardCents: 0,
                  status: "pending_deposit",
                },
              ];
              const updatedReferrerDesk: StoredDeskData = {
                ...matchedDesk,
                referrals: updatedReferrals,
              };
              await supabase
                .from("tradebot_desk_states")
                .update({ data: updatedReferrerDesk, updated_at: now })
                .eq("owner_key", matchedOwnerKey);
              await supabase.from("tradebot_referrals").insert({
                id: refId,
                referrer_email: matchedOwnerKey,
                referred_email: email,
                referred_name: fullName,
                referral_code: refCode,
                reward_cents: 0,
                status: "pending_deposit",
                created_at: now,
              });
              referralApplied = true;
            }
          }

          return {
            ok: true,
            account: { first, last, email },
            deskJson: JSON.stringify(freshDesk),
            referralApplied,
          };
        }
      }

      const sql = await getFallbackSql();
      const existing = await sql<{ email: string }>`
        SELECT email FROM tradebot_accounts WHERE email = ${email} LIMIT 1
      `;
      if (existing.length > 0) {
        return { ok: false, error: "An account with this email already exists." };
      }

      await sql`
        INSERT INTO tradebot_accounts (email, first_name, last_name, password_hash, referral_code, referred_by, created_at, updated_at)
        VALUES (${email}, ${first}, ${last}, ${passwordHash}, ${freshDesk.profile.code}, ${refCode || null}, now(), now())
      `;
      const deskJson = JSON.stringify(freshDesk);
      await sql`
        INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
        VALUES (${email}, ${deskJson}::jsonb, now())
        ON CONFLICT (owner_key) DO UPDATE SET
          data = EXCLUDED.data,
          updated_at = now()
      `;

      let referralApplied = false;
      if (refCode) {
        const rows = await sql<{ owner_key: string; data: unknown }>`
          SELECT owner_key, data FROM tradebot_desk_states WHERE owner_key <> ${email}
        `;
        for (const row of rows) {
          const parsed = parseJsonData<StoredDeskData>(row.data);
          if (parsed?.profile?.code?.toUpperCase() === refCode) {
            const refId = `ref_${Date.now().toString(36)}`;
            const updatedReferrerDesk: StoredDeskData = {
              ...parsed,
              referrals: [
                ...(Array.isArray(parsed.referrals) ? parsed.referrals : []),
                {
                  id: refId,
                  name: fullName,
                  email,
                  joinedAt: now,
                  rewardCents: 0,
                  status: "pending_deposit",
                },
              ],
            };
            const refJson = JSON.stringify(updatedReferrerDesk);
            await sql`
              UPDATE tradebot_desk_states
              SET data = ${refJson}::jsonb, updated_at = now()
              WHERE owner_key = ${row.owner_key}
            `;
            await sql`
              INSERT INTO tradebot_referrals (id, referrer_email, referred_email, referred_name, referral_code, reward_cents, status, created_at)
              VALUES (${refId}, ${row.owner_key}, ${email}, ${fullName}, ${refCode}, 0, 'pending_deposit', ${now})
            `;
            referralApplied = true;
            break;
          }
        }
      }

      return {
        ok: true,
        account: { first, last, email },
        deskJson,
        referralApplied,
      };
    },
  );

export const signInAccountFn = createServerFn({ method: "POST" })
  .validator((input: { email: string; password: string }) => input)
  .handler(
    async ({
      data,
    }): Promise<
      | { ok: true; account: PublicAccount; deskJson: string }
      | { ok: false; error: string }
    > => {
      const email = data.email.trim().toLowerCase();
      if (!email || !data.password) {
        return { ok: false, error: "Email or password does not match an account." };
      }

      const { getSupabaseAdmin } = await import("@/lib/supabase.server");
      const supabase = getSupabaseAdmin();

      if (supabase) {
        const { data: row, error } = await supabase
          .from("tradebot_accounts")
          .select("email, first_name, last_name, password_hash, created_at")
          .eq("email", email)
          .maybeSingle<{
            email: string;
            first_name: string;
            last_name: string;
            password_hash: string;
            created_at: string;
          }>();
        if (error && error.code && error.code !== "PGRST205" && error.code !== "42P01") {
          return { ok: false, error: "Could not verify account with Supabase." };
        }
        if (!row || !(await verifyPassword(data.password, row.password_hash))) {
          return { ok: false, error: "Email or password does not match an account." };
        }

        const { data: deskRow } = await supabase
          .from("tradebot_desk_states")
          .select("data")
          .eq("owner_key", email)
          .maybeSingle<{ data: unknown }>();

        let desk = parseJsonData<StoredDeskData>(deskRow?.data);
        if (!desk) {
          desk = buildFreshDeskData(`${row.first_name} ${row.last_name}`.trim(), row.email, row.created_at);
          await supabase.from("tradebot_desk_states").upsert(
            { owner_key: email, data: desk, updated_at: new Date().toISOString() },
            { onConflict: "owner_key" },
          );
        }

        return {
          ok: true,
          account: { first: row.first_name, last: row.last_name, email: row.email },
          deskJson: JSON.stringify(desk),
        };
      }

      const sql = await getFallbackSql();
      const rows = await sql<{
        email: string;
        first_name: string;
        last_name: string;
        password_hash: string;
        created_at: string;
      }>`
        SELECT email, first_name, last_name, password_hash, created_at
        FROM tradebot_accounts
        WHERE email = ${email}
        LIMIT 1
      `;
      const row = rows[0];
      if (!row || !(await verifyPassword(data.password, row.password_hash))) {
        return { ok: false, error: "Email or password does not match an account." };
      }

      const deskRows = await sql<{ data: unknown }>`
        SELECT data FROM tradebot_desk_states WHERE owner_key = ${email} LIMIT 1
      `;
      let desk = parseJsonData<StoredDeskData>(deskRows[0]?.data);
      if (!desk) {
        desk = buildFreshDeskData(`${row.first_name} ${row.last_name}`.trim(), row.email, row.created_at);
        const deskJson = JSON.stringify(desk);
        await sql`
          INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
          VALUES (${email}, ${deskJson}::jsonb, now())
          ON CONFLICT (owner_key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
        `;
      }

      return {
        ok: true,
        account: { first: row.first_name, last: row.last_name, email: row.email },
        deskJson: JSON.stringify(desk),
      };
    },
  );

export const findAccountFn = createServerFn({ method: "POST" })
  .validator((input: { email: string }) => input)
  .handler(async ({ data }): Promise<{ exists: boolean }> => {
    const email = data.email.trim().toLowerCase();
    if (!email) return { exists: false };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_accounts")
        .select("email")
        .eq("email", email)
        .maybeSingle<{ email: string }>();
      if (error) return { exists: false };
      return { exists: Boolean(row) };
    }

    const sql = await getFallbackSql();
    const rows = await sql<{ email: string }>`
      SELECT email FROM tradebot_accounts WHERE email = ${email} LIMIT 1
    `;
    return { exists: rows.length > 0 };
  });

export const updatePasswordFn = createServerFn({ method: "POST" })
  .validator((input: { email: string; password: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const email = data.email.trim().toLowerCase();
    if (!email || data.password.length < 8) return { ok: false };
    const passwordHash = await hashPassword(data.password);

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: updated, error } = await supabase
        .from("tradebot_accounts")
        .update({
          password_hash: passwordHash,
          updated_at: new Date().toISOString(),
        })
        .eq("email", email)
        .select("email");
      if (error) return { ok: false };
      return { ok: Array.isArray(updated) && updated.length > 0 };
    }

    const sql = await getFallbackSql();
    const rows = await sql<{ email: string }>`
      UPDATE tradebot_accounts
      SET password_hash = ${passwordHash}, updated_at = now()
      WHERE email = ${email}
      RETURNING email
    `;
    return { ok: rows.length > 0 };
  });

export const loadDeskStateFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string }) => input)
  .handler(async ({ data }): Promise<{ json: string | null }> => {
    const ownerKey = data.ownerKey.trim().toLowerCase();
    if (!ownerKey) return { json: null };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_desk_states")
        .select("data")
        .eq("owner_key", ownerKey)
        .maybeSingle<{ data: unknown }>();
      if (error || !row) return { json: null };
      return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
    }

    const sql = await getFallbackSql();
    const rows = await sql<{ data: unknown }>`
      SELECT data FROM tradebot_desk_states WHERE owner_key = ${ownerKey} LIMIT 1
    `;
    const row = rows[0];
    if (!row) return { json: null };
    return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
  });

async function checkAndRewardReferrerOnDeposit(depositorEmail: string, depositAmountCents: number) {
  if (depositAmountCents <= 0) return;
  const { getSupabaseAdmin } = await import("@/lib/supabase.server");
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data: userAcc } = await supabase
      .from("tradebot_accounts")
      .select("first_name, last_name, referred_by")
      .eq("email", depositorEmail)
      .maybeSingle<{ first_name: string; last_name: string; referred_by: string | null }>();

    if (!userAcc?.referred_by) return;

    const { data: refAcc } = await supabase
      .from("tradebot_accounts")
      .select("email")
      .eq("referral_code", userAcc.referred_by.toUpperCase())
      .maybeSingle<{ email: string }>();

    if (!refAcc?.email) return;

    const { data: adminRow } = await supabase
      .from("tradebot_admin_states")
      .select("data")
      .eq("id", "default")
      .maybeSingle<{ data: unknown }>();
    const adminConfig = parseJsonData<{
      referralConfig?: {
        rewardType?: "fixed" | "percentage";
        rewardValue?: number;
      };
    }>(adminRow?.data);

    const rewardType = adminConfig?.referralConfig?.rewardType ?? "fixed";
    const rewardVal = adminConfig?.referralConfig?.rewardValue ?? 10;
    const rewardCents =
      rewardType === "percentage"
        ? Math.round((depositAmountCents * rewardVal) / 100)
        : Math.round(rewardVal * 100);

    const { data: deskRow } = await supabase
      .from("tradebot_desk_states")
      .select("data")
      .eq("owner_key", refAcc.email)
      .maybeSingle<{ data: unknown }>();
    const desk = parseJsonData<StoredDeskData>(deskRow?.data);
    if (!desk || !Array.isArray(desk.referrals)) return;

    let modified = false;
    const updatedReferrals = desk.referrals.map((r) => {
      if (r.email === depositorEmail && r.status === "pending_deposit") {
        modified = true;
        return {
          ...r,
          status: "active" as const,
          rewardCents,
          depositCents: depositAmountCents,
        };
      }
      return r;
    });

    if (!modified) return;

    const now = new Date().toISOString();
    const ledgerEntry: LedgerEntry = {
      id: `led_ref_${Date.now().toString(36)}`,
      kind: "referral",
      amountCents: rewardCents,
      status: "completed",
      source: `Referral deposit commission (${userAcc.first_name} ${userAcc.last_name})`,
      createdAt: now,
    };

    const updatedDesk: StoredDeskData = {
      ...desk,
      withdrawableCents: (desk.withdrawableCents ?? 0) + rewardCents,
      referrals: updatedReferrals,
      ledger: [ledgerEntry, ...(desk.ledger ?? [])],
    };

    await supabase
      .from("tradebot_desk_states")
      .update({ data: updatedDesk, updated_at: now })
      .eq("owner_key", refAcc.email);

    await supabase
      .from("tradebot_referrals")
      .update({ status: "active", reward_cents: rewardCents })
      .eq("referrer_email", refAcc.email)
      .eq("referred_email", depositorEmail);

    await syncLedgerTransactionsSupabase(supabase, refAcc.email, [ledgerEntry]);
  }
}

export const saveDeskStateFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; json: string }) => input)
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const ownerKey = data.ownerKey.trim().toLowerCase();
    if (!ownerKey) return { ok: true };
    const parsed = JSON.parse(data.json) as Record<string, unknown>;

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      await supabase.from("tradebot_desk_states").upsert(
        {
          owner_key: ownerKey,
          data: parsed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_key" },
      );
      await syncLedgerTransactionsSupabase(supabase, ownerKey, parsed.ledger);
      if (Array.isArray(parsed.ledger)) {
        const latestDeposit = (parsed.ledger as LedgerEntry[]).find(
          (e) => e.kind === "deposit" && e.status === "completed",
        );
        if (latestDeposit && latestDeposit.amountCents > 0) {
          void checkAndRewardReferrerOnDeposit(ownerKey, latestDeposit.amountCents);
        }
      }
      return { ok: true };
    }

    const sql = await getFallbackSql();
    await sql`
      INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
      VALUES (${ownerKey}, ${data.json}::jsonb, now())
      ON CONFLICT (owner_key) DO UPDATE SET
        data = EXCLUDED.data,
        updated_at = now()
    `;
    await syncLedgerTransactionsFallback(sql, ownerKey, parsed.ledger);
    return { ok: true };
  });

export const loadAdminStateFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ json: string | null }> => {
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_admin_states")
        .select("data")
        .eq("id", "default")
        .maybeSingle<{ data: unknown }>();
      if (error || !row) return { json: null };
      return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
    }

    const sql = await getFallbackSql();
    const rows = await sql<{ data: unknown }>`
      SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
    `;
    const row = rows[0];
    if (!row) return { json: null };
    return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
  },
);

export const loadPublicLevelsFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ levelsJson: string | null; referralConfigJson: string | null }> => {
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: row } = await supabase
        .from("tradebot_admin_states")
        .select("data")
        .eq("id", "default")
        .maybeSingle<{ data: unknown }>();
      const parsed = parseJsonData<{ levels?: unknown[]; referralConfig?: unknown }>(row?.data);
      return {
        levelsJson: Array.isArray(parsed?.levels) && parsed.levels.length > 0 ? JSON.stringify(parsed.levels) : null,
        referralConfigJson: parsed?.referralConfig ? JSON.stringify(parsed.referralConfig) : null,
      };
    }

    const sql = await getFallbackSql();
    const rows = await sql<{ data: unknown }>`
      SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
    `;
    const parsed = parseJsonData<{ levels?: unknown[]; referralConfig?: unknown }>(rows[0]?.data);
    return {
      levelsJson: Array.isArray(parsed?.levels) && parsed.levels.length > 0 ? JSON.stringify(parsed.levels) : null,
      referralConfigJson: parsed?.referralConfig ? JSON.stringify(parsed.referralConfig) : null,
    };
  },
);

export const saveAdminStateFn = createServerFn({ method: "POST" })
  .validator((input: { json: string }) => input)
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const parsed = JSON.parse(data.json) as Record<string, unknown>;

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      await supabase.from("tradebot_admin_states").upsert(
        {
          id: "default",
          data: parsed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
      return { ok: true };
    }

    const sql = await getFallbackSql();
    await sql`
      INSERT INTO tradebot_admin_states (id, data, updated_at)
      VALUES ('default', ${data.json}::jsonb, now())
      ON CONFLICT (id) DO UPDATE SET
        data = EXCLUDED.data,
        updated_at = now()
    `;
    return { ok: true };
  });

export const loadAdminSnapshotFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ json: string }> => {
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    let accounts: Array<{ email: string; first_name: string; last_name: string; created_at: string }> = [];
    let deskRows: Array<{ owner_key: string; data: unknown; updated_at: string }> = [];
    let adminConfig: Record<string, unknown> = {};

    if (supabase) {
      const [accRes, deskRes, adminRes] = await Promise.all([
        supabase.from("tradebot_accounts").select("email, first_name, last_name, created_at").order("created_at", { ascending: false }),
        supabase.from("tradebot_desk_states").select("owner_key, data, updated_at"),
        supabase.from("tradebot_admin_states").select("data").eq("id", "default").maybeSingle<{ data: unknown }>(),
      ]);
      accounts = (accRes.data ?? []) as typeof accounts;
      deskRows = (deskRes.data ?? []) as typeof deskRows;
      adminConfig = parseJsonData<Record<string, unknown>>(adminRes.data?.data) ?? {};
    } else {
      const sql = await getFallbackSql();
      accounts = await sql<{ email: string; first_name: string; last_name: string; created_at: string }>`
        SELECT email, first_name, last_name, created_at FROM tradebot_accounts ORDER BY created_at DESC
      `;
      deskRows = await sql<{ owner_key: string; data: unknown; updated_at: string }>`
        SELECT owner_key, data, updated_at FROM tradebot_desk_states
      `;
      const adminRows = await sql<{ data: unknown }>`
        SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
      `;
      adminConfig = parseJsonData<Record<string, unknown>>(adminRows[0]?.data) ?? {};
    }

    const deskMap = new Map<string, { desk: StoredDeskData; updatedAt: string }>();
    for (const row of deskRows) {
      const parsed = parseJsonData<StoredDeskData>(row.data);
      if (parsed) {
        deskMap.set(row.owner_key.trim().toLowerCase(), { desk: parsed, updatedAt: row.updated_at });
      }
    }

    const users = await Promise.all(
      accounts.map(async (acc) => {
        const key = acc.email.trim().toLowerCase();
        const entry = deskMap.get(key);
        const desk = entry?.desk ?? buildFreshDeskData(`${acc.first_name} ${acc.last_name}`.trim(), key, acc.created_at);
        const userId = await stableUserId(key);
        const levelIdx = desk.cycle ? desk.cycle.level : 0;
        const vip = desk.vipOverride || VIP_BY_LEVEL[levelIdx] || "Starter";
        const completedTasks = desk.completedTaskIds?.length ?? 0;
        const taskState =
          desk.status === "Blocked"
            ? "Suspended"
            : completedTasks > 0
              ? "Completed"
              : (desk.depositTaskCents ?? 0) > 0
                ? "In Progress"
                : "Not Started";
        const lastIso = desk.ledger?.[0]?.createdAt ?? entry?.updatedAt ?? acc.created_at;
        return {
          id: userId,
          email: key,
          name: `${acc.first_name} ${acc.last_name}`.trim() || desk.profile?.name || key,
          status: desk.status ?? "Active",
          vip,
          withdrawableCents: desk.withdrawableCents ?? 0,
          tradingCents: desk.tradingCents ?? 0,
          taskState,
          cycleId: desk.cycle ? desk.cycle.id : null,
          cycleStatus: desk.cycle ? (desk.cycle.status === "active" ? "Live" : "Closing") : null,
          lastActivity: formatRelativeTime(lastIso),
          joined: new Date(desk.joinedAt || acc.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        };
      }),
    );

    const userIdByEmail = new Map(users.map((u) => [u.email, u.id]));
    const deposits: Array<{
      id: string;
      userId: string;
      userEmail: string;
      amountCents: number;
      status: "Pending" | "Verified" | "Rejected";
      submittedAt: string;
      source: string;
    }> = [];
    const withdrawals: Array<{
      id: string;
      userId: string;
      userEmail: string;
      amountCents: number;
      status: "Pending review" | "Recorded" | "Completed" | "Rejected";
      submittedAt: string;
    }> = [];
    const ledgerAudit: Array<{
      id: string;
      userId: string;
      type: "Deposit" | "Withdrawal" | "Bonus" | "Admin action";
      amountCents: number | null;
      status: "Completed" | "Pending" | "Rejected";
      at: string;
      note: string;
    }> = [];

    for (const acc of accounts) {
      const email = acc.email.trim().toLowerCase();
      const userId = userIdByEmail.get(email) ?? (await stableUserId(email));
      const desk = deskMap.get(email)?.desk;
      if (!desk || !Array.isArray(desk.ledger)) continue;

      for (const item of desk.ledger) {
        if (item.kind === "deposit") {
          const dStatus =
            item.status === "rejected" ? "Rejected" : item.status === "pending" ? "Pending" : "Verified";
          deposits.push({
            id: item.id,
            userId,
            userEmail: email,
            amountCents: Math.abs(item.amountCents),
            status: dStatus,
            submittedAt: item.createdAt,
            source: item.source,
          });
          ledgerAudit.push({
            id: item.id,
            userId,
            type: "Deposit",
            amountCents: Math.abs(item.amountCents),
            status: dStatus === "Verified" ? "Completed" : dStatus,
            at: item.createdAt,
            note: item.source,
          });
        } else if (item.kind === "withdrawal") {
          const wStatus =
            item.status === "rejected"
              ? "Rejected"
              : item.status === "pending"
                ? "Pending review"
                : "Completed";
          withdrawals.push({
            id: item.id,
            userId,
            userEmail: email,
            amountCents: Math.abs(item.amountCents),
            status: wStatus,
            submittedAt: item.createdAt,
          });
          ledgerAudit.push({
            id: item.id,
            userId,
            type: "Withdrawal",
            amountCents: Math.abs(item.amountCents),
            status: wStatus === "Completed" ? "Completed" : wStatus === "Rejected" ? "Rejected" : "Pending",
            at: item.createdAt,
            note: item.source,
          });
        } else if (item.kind === "referral" || item.kind === "income") {
          ledgerAudit.push({
            id: item.id,
            userId,
            type: "Bonus",
            amountCents: Math.abs(item.amountCents),
            status: "Completed",
            at: item.createdAt,
            note: item.source,
          });
        }
      }
    }

    deposits.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    withdrawals.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    const storedAudit = Array.isArray(adminConfig.audit)
      ? (adminConfig.audit as typeof ledgerAudit)
      : [];
    const seenIds = new Set(storedAudit.map((row) => row.id));
    const combinedAudit = [
      ...storedAudit,
      ...ledgerAudit.filter((row) => !seenIds.has(row.id)),
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return {
      json: JSON.stringify({
        ...adminConfig,
        users,
        deposits,
        withdrawals,
        audit: combinedAudit,
      }),
    };
  },
);

export const adminUpdateUserDeskFn = createServerFn({ method: "POST" })
  .validator(
    (input: {
      email: string;
      action: "adjustBalance" | "setStatus" | "setVip" | "setDepositStatus" | "setWithdrawalStatus";
      field?: "withdrawableCents" | "tradingCents";
      deltaCents?: number;
      status?: string;
      vip?: string;
      ledgerId?: string;
    }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const email = data.email.trim().toLowerCase();
    if (!email) return { ok: false, error: "Missing user email." };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    let desk: StoredDeskData | null = null;
    if (supabase) {
      const { data: row } = await supabase
        .from("tradebot_desk_states")
        .select("data")
        .eq("owner_key", email)
        .maybeSingle<{ data: unknown }>();
      desk = parseJsonData<StoredDeskData>(row?.data);
    } else {
      const sql = await getFallbackSql();
      const rows = await sql<{ data: unknown }>`
        SELECT data FROM tradebot_desk_states WHERE owner_key = ${email} LIMIT 1
      `;
      desk = parseJsonData<StoredDeskData>(rows[0]?.data);
    }

    if (!desk) {
      desk = buildFreshDeskData(email, email, now);
    }

    if (data.action === "adjustBalance" && data.field && typeof data.deltaCents === "number") {
      const current = desk[data.field] ?? 0;
      const next = Math.max(0, current + data.deltaCents);
      desk[data.field] = next;
      const entry: LedgerEntry = {
        id: `led_adm_${Date.now().toString(36)}`,
        kind: data.deltaCents >= 0 ? "deposit" : "withdrawal",
        amountCents: data.deltaCents,
        status: "completed",
        source: `Admin adjustment (${data.field === "tradingCents" ? "Trading" : "Withdrawable"})`,
        createdAt: now,
      };
      desk.ledger = [entry, ...(desk.ledger ?? [])];
    } else if (data.action === "setStatus" && data.status) {
      if (data.status === "Active" || data.status === "Inactive" || data.status === "Blocked") {
        desk.status = data.status;
      }
    } else if (data.action === "setVip" && data.vip) {
      desk.vipOverride = data.vip;
      const vipIdx = VIP_BY_LEVEL.indexOf(data.vip as (typeof VIP_BY_LEVEL)[number]);
      if (vipIdx >= 0) {
        desk.unlockedThrough = Math.max(desk.unlockedThrough ?? 0, Math.min(3, vipIdx)) as LevelId;
      }
    } else if (data.action === "setDepositStatus" && data.ledgerId && data.status) {
      const targetStatus: LedgerEntry["status"] =
        data.status === "Rejected" ? "rejected" : data.status === "Pending" ? "pending" : "completed";
      desk.ledger = (desk.ledger ?? []).map((entry) => {
        if (entry.id !== data.ledgerId) return entry;
        const wasCompleted = entry.status === "completed";
        const willComplete = targetStatus === "completed";
        if (!wasCompleted && willComplete) {
          desk!.tradingCents = (desk!.tradingCents ?? 0) + Math.abs(entry.amountCents);
        } else if (wasCompleted && !willComplete) {
          desk!.tradingCents = Math.max(0, (desk!.tradingCents ?? 0) - Math.abs(entry.amountCents));
        }
        return { ...entry, status: targetStatus };
      });
    } else if (data.action === "setWithdrawalStatus" && data.ledgerId && data.status) {
      const targetStatus: LedgerEntry["status"] =
        data.status === "Rejected"
          ? "rejected"
          : data.status === "Pending review" || data.status === "Recorded"
            ? "pending"
            : "completed";
      desk.ledger = (desk.ledger ?? []).map((entry) => {
        if (entry.id !== data.ledgerId) return entry;
        const wasRejected = entry.status === "rejected";
        const willReject = targetStatus === "rejected";
        if (!wasRejected && willReject) {
          desk!.withdrawableCents = (desk!.withdrawableCents ?? 0) + Math.abs(entry.amountCents);
        } else if (wasRejected && !willReject) {
          desk!.withdrawableCents = Math.max(0, (desk!.withdrawableCents ?? 0) - Math.abs(entry.amountCents));
        }
        return { ...entry, status: targetStatus };
      });
    }

    if (supabase) {
      await supabase.from("tradebot_desk_states").upsert(
        { owner_key: email, data: desk, updated_at: now },
        { onConflict: "owner_key" },
      );
      await syncLedgerTransactionsSupabase(supabase, email, desk.ledger);
    } else {
      const sql = await getFallbackSql();
      const json = JSON.stringify(desk);
      await sql`
        INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
        VALUES (${email}, ${json}::jsonb, now())
        ON CONFLICT (owner_key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
      `;
      await syncLedgerTransactionsFallback(sql, email, desk.ledger);
    }

    return { ok: true };
  });

export const submitSupportTicketFn = createServerFn({ method: "POST" })
  .validator((input: { email: string; subject: string; message: string }) => input)
  .handler(async ({ data }): Promise<{ ok: true; ticketId: string } | { ok: false; error: string }> => {
    const email = data.email.trim().toLowerCase();
    const subject = data.subject.trim();
    const message = data.message.trim();
    if (!email || !email.includes("@") || !subject || !message) {
      return { ok: false, error: "Please enter a valid email, subject, and message." };
    }
    const ticketId = `SUP-${Date.now().toString(36).toUpperCase()}`;
    const now = new Date().toISOString();
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { error } = await supabase.from("tradebot_support_tickets").insert({
        id: ticketId,
        email,
        subject,
        message,
        status: "open",
        created_at: now,
      });
      if (!error) {
        return { ok: true, ticketId };
      }
      if (!isMissingTableError(error.code, error.message)) {
        return { ok: false, error: "Could not save support request to Supabase." };
      }
      // Fall through to fallback SQL if table is missing
    }

    const sql = await getFallbackSql();
    await sql`
      INSERT INTO tradebot_support_tickets (id, email, subject, message, status, created_at)
      VALUES (${ticketId}, ${email}, ${subject}, ${message}, 'open', ${now})
    `;
    return { ok: true, ticketId };
  });

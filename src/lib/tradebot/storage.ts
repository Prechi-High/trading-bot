import { createServerFn } from "@tanstack/react-start";
import { resolveTelegramOwnerKey } from "@/lib/telegram-session";
import {
  addDays,
  computeMilestoneRewardCents,
  DEFAULT_LEVELS,
  DEFAULT_DAILY_CHECK_IN,
  dailyIncome,
  levelById,
  type Cycle,
  type EarningSchedule,
  type LedgerEntry,
  type LevelId,
  type Referral,
  type WithdrawalSettings,
} from "@/lib/desk/model";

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
  claimedMilestoneIds?: string[];
  bonusTradeClaimed?: boolean;
  accrualCents: number;
  depositTaskCents: number;
  completedTaskIds?: string[];
  checkedInDate?: string | null;
  checkInDay?: number;
  joinedAt?: string;
  status?: "Active" | "Inactive" | "Blocked";
  vipOverride?: string;
  debugEarningEnabled?: boolean;
  debugEarningIntervalSeconds?: number;
  withdrawalReceipts?: Record<string, { dataUrl: string; name: string }>;
  assignedWithdrawalTasks?: Array<{
    id: string;
    withdrawalId?: string;
    name: string;
    amountType: "fixed" | "percentage";
    fixedCents: number;
    percent: number;
    percentBasis: string;
    rewardMultiplier: number;
    rewardBasis: string;
    status: "pending" | "paid";
    createdAt: string;
  }>;
};

type PgSql = {
  <T = Record<string, unknown>>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T[]>;
};

type LocalAccountRow = {
  email: string;
  first_name: string;
  last_name: string;
  password_hash: string;
  referral_code: string | null;
  referred_by: string | null;
  created_at: string;
  updated_at: string;
};

type LocalDeskRow = {
  owner_key: string;
  data: StoredDeskData;
  updated_at: string;
};

type LocalTxRow = {
  id: string;
  owner_email: string;
  kind: string;
  amount_cents: number;
  status: string;
  source: string;
  created_at: string;
};

type LocalReferralRow = {
  id: string;
  referrer_email: string;
  referred_email: string;
  referred_name: string;
  referral_code: string;
  reward_cents: number;
  status: string;
  created_at: string;
};

type LocalTicketRow = {
  id: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
};

type LocalStore = {
  accounts: Record<string, LocalAccountRow>;
  deskStates: Record<string, LocalDeskRow>;
  adminState: Record<string, unknown> | null;
  transactions: Record<string, LocalTxRow>;
  referrals: Record<string, LocalReferralRow>;
  supportTickets: LocalTicketRow[];
};

const globalStoreRef = globalThis as typeof globalThis & {
  __tradebotPgSql__?: Promise<PgSql>;
  __tradebotMemStore__?: LocalStore;
  __tradebotStoreLock__?: Promise<void>;
};

function getDatabaseUrl(): string | undefined {
  const raw = typeof process !== "undefined" ? process.env.DATABASE_URL?.trim() ?? "" : "";
  return /^postgres(?:ql)?:\/\//i.test(raw) ? raw : undefined;
}

async function getPostgresSql(): Promise<PgSql | null> {
  const databaseUrl = getDatabaseUrl();
  if (!databaseUrl) return null;

  globalStoreRef.__tradebotPgSql__ ??= (async () => {
    const { Pool } = await import("pg");
    const isLocal =
      /localhost|127\.0\.0\.1/.test(databaseUrl) || /sslmode=disable/i.test(databaseUrl);
    const pool = new Pool({
      connectionString: databaseUrl,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    });

    await pool.query(`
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
      const res = await pool.query(text, values);
      return res.rows as T[];
    };
  })().catch((err) => {
    globalStoreRef.__tradebotPgSql__ = undefined;
    throw err;
  });

  return globalStoreRef.__tradebotPgSql__;
}

function emptyLocalStore(): LocalStore {
  return {
    accounts: {},
    deskStates: {},
    adminState: null,
    transactions: {},
    referrals: {},
    supportTickets: [],
  };
}

function normalizeLocalStore(raw: unknown): LocalStore {
  const base = emptyLocalStore();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const obj = raw as Partial<LocalStore>;
  return {
    accounts: obj.accounts && typeof obj.accounts === "object" ? obj.accounts : {},
    deskStates: obj.deskStates && typeof obj.deskStates === "object" ? obj.deskStates : {},
    adminState:
      obj.adminState && typeof obj.adminState === "object" && !Array.isArray(obj.adminState)
        ? obj.adminState
        : null,
    transactions: obj.transactions && typeof obj.transactions === "object" ? obj.transactions : {},
    referrals: obj.referrals && typeof obj.referrals === "object" ? obj.referrals : {},
    supportTickets: Array.isArray(obj.supportTickets) ? obj.supportTickets : [],
  };
}

async function readLocalStoreFromDisk(): Promise<LocalStore> {
  if (typeof process !== "undefined" && process.env.VERCEL === "1") {
    globalStoreRef.__tradebotMemStore__ ??= emptyLocalStore();
    return globalStoreRef.__tradebotMemStore__;
  }
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const filePath = path.join(process.cwd(), ".data", "tradebot-store.json");
    if (fs.existsSync(filePath)) {
      const text = fs.readFileSync(filePath, "utf8");
      const parsed = normalizeLocalStore(JSON.parse(text));
      globalStoreRef.__tradebotMemStore__ = parsed;
      return parsed;
    }
  } catch {
    /* fall back to in-memory store when filesystem is unavailable */
  }
  globalStoreRef.__tradebotMemStore__ ??= emptyLocalStore();
  return globalStoreRef.__tradebotMemStore__;
}

async function writeLocalStoreToDisk(store: LocalStore): Promise<void> {
  globalStoreRef.__tradebotMemStore__ = store;
  if (typeof process !== "undefined" && process.env.VERCEL === "1") {
    return;
  }
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const dirPath = path.join(process.cwd(), ".data");
    const filePath = path.join(dirPath, "tradebot-store.json");
    const tmpPath = path.join(dirPath, `tradebot-store.${process.pid}.${Date.now()}.tmp`);
    fs.mkdirSync(dirPath, { recursive: true });
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch {
    /* keep in-memory store if directory is read-only */
  }
}

async function withLocalStore<T>(
  fn: (store: LocalStore) => Promise<{ result: T; dirty: boolean }> | { result: T; dirty: boolean },
): Promise<T> {
  const prev = globalStoreRef.__tradebotStoreLock__ ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalStoreRef.__tradebotStoreLock__ = prev.catch(() => undefined).then(() => next);
  await prev.catch(() => undefined);
  try {
    const store = await readLocalStoreFromDisk();
    const { result, dirty } = await fn(store);
    if (dirty) {
      await writeLocalStoreToDisk(store);
    }
    return result;
  } finally {
    release();
  }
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
  const digest = createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  return `USR-${digest}`;
}

function makeReferralCode(name: string): string {
  const base =
    (name.split(" ")[0] || "TRD")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 4) || "TRD";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${base}${suffix}`;
}

function buildFreshDeskData(
  name: string,
  email: string,
  joinedAt = new Date().toISOString(),
): StoredDeskData {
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
    claimedMilestoneIds: [],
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

async function syncLedgerTransactionsPg(sql: PgSql, ownerEmail: string, ledger: unknown) {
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

function syncLedgerTransactionsLocal(store: LocalStore, ownerEmail: string, ledger: unknown) {
  if (!Array.isArray(ledger) || ledger.length === 0) return;
  for (const item of ledger.slice(0, 50)) {
    if (!item || typeof item !== "object" || typeof (item as LedgerEntry).id !== "string") continue;
    const entry = item as LedgerEntry;
    store.transactions[entry.id] = {
      id: entry.id,
      owner_email: ownerEmail,
      kind: entry.kind,
      amount_cents: Math.trunc(entry.amountCents),
      status: entry.status,
      source: entry.source,
      created_at: entry.createdAt,
    };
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
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const registerAccountFn = createServerFn({ method: "POST" })
  .validator(
    (input: { first: string; last: string; email: string; password: string; referralCode?: string }) =>
      input,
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
      // When DATABASE_URL is configured (the VPS), use the authoritative PostgreSQL database directly.\n      // Vercel does not have DATABASE_URL, so it continues to use Supabase.\n      const pgSql = await getPostgresSql();\n      const { getSupabaseAdmin } = await import("@/lib/supabase.server");\n      const supabase = pgSql ? null : getSupabaseAdmin();

      if (supabase) {
        const { data: existing, error: existErr } = await supabase
          .from("tradebot_accounts")
          .select("email")
          .eq("email", email)
          .maybeSingle<{ email: string }>();

        if (existErr && existErr.code && !isMissingTableError(existErr.code, existErr.message)) {
          return { ok: false, error: "Could not reach database." };
        }

        if (!existErr || !isMissingTableError(existErr.code, existErr.message)) {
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

          if (insertErr && !isMissingTableError(insertErr.code, insertErr.message)) {
            return { ok: false, error: "Could not create account." };
          }

          if (!insertErr) {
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
                return { ok: false, error: "Could not initialize user state." };
              }
            } else {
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
        }
      }

      const pgSql = await getPostgresSql();
      if (pgSql) {
        const existing = await pgSql<{ email: string }>`
          SELECT email FROM tradebot_accounts WHERE email = ${email} LIMIT 1
        `;
        if (existing.length > 0) {
          return { ok: false, error: "An account with this email already exists." };
        }

        await pgSql`
          INSERT INTO tradebot_accounts (email, first_name, last_name, password_hash, referral_code, referred_by, created_at, updated_at)
          VALUES (${email}, ${first}, ${last}, ${passwordHash}, ${freshDesk.profile.code}, ${refCode || null}, now(), now())
        `;
        const deskJson = JSON.stringify(freshDesk);
        await pgSql`
          INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
          VALUES (${email}, ${deskJson}::jsonb, now())
          ON CONFLICT (owner_key) DO UPDATE SET
            data = EXCLUDED.data,
            updated_at = now()
        `;

        let referralApplied = false;
        if (refCode) {
          const rows = await pgSql<{ owner_key: string; data: unknown }>`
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
              await pgSql`
                UPDATE tradebot_desk_states
                SET data = ${refJson}::jsonb, updated_at = now()
                WHERE owner_key = ${row.owner_key}
              `;
              await pgSql`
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
      }

      return withLocalStore<
        | { ok: true; account: PublicAccount; deskJson: string; referralApplied: boolean }
        | { ok: false; error: string }
      >((store) => {
        if (store.accounts[email]) {
          return {
            dirty: false,
            result: { ok: false, error: "An account with this email already exists." },
          };
        }

        store.accounts[email] = {
          email,
          first_name: first,
          last_name: last,
          password_hash: passwordHash,
          referral_code: freshDesk.profile.code,
          referred_by: refCode || null,
          created_at: now,
          updated_at: now,
        };
        store.deskStates[email] = {
          owner_key: email,
          data: freshDesk,
          updated_at: now,
        };

        let referralApplied = false;
        if (refCode) {
          for (const [ownerKey, row] of Object.entries(store.deskStates)) {
            if (ownerKey === email) continue;
            if (row.data?.profile?.code?.toUpperCase() === refCode) {
              const refId = `ref_${Date.now().toString(36)}`;
              row.data = {
                ...row.data,
                referrals: [
                  ...(Array.isArray(row.data.referrals) ? row.data.referrals : []),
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
              row.updated_at = now;
              store.referrals[refId] = {
                id: refId,
                referrer_email: ownerKey,
                referred_email: email,
                referred_name: fullName,
                referral_code: refCode,
                reward_cents: 0,
                status: "pending_deposit",
                created_at: now,
              };
              referralApplied = true;
              break;
            }
          }
        }

        return {
          dirty: true,
          result: {
            ok: true as const,
            account: { first, last, email },
            deskJson: JSON.stringify(freshDesk),
            referralApplied,
          },
        };
      });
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
        if (error && error.code && !isMissingTableError(error.code, error.message)) {
          return { ok: false, error: "Could not verify account right now." };
        }
        if (!error) {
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
            desk = buildFreshDeskData(
              `${row.first_name} ${row.last_name}`.trim(),
              row.email,
              row.created_at,
            );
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
      }

      const pgSql = await getPostgresSql();
      if (pgSql) {
        const rows = await pgSql<{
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

        const deskRows = await pgSql<{ data: unknown }>`
          SELECT data FROM tradebot_desk_states WHERE owner_key = ${email} LIMIT 1
        `;
        let desk = parseJsonData<StoredDeskData>(deskRows[0]?.data);
        if (!desk) {
          desk = buildFreshDeskData(
            `${row.first_name} ${row.last_name}`.trim(),
            row.email,
            row.created_at,
          );
          const deskJson = JSON.stringify(desk);
          await pgSql`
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
      }

      return withLocalStore<
        | { ok: true; account: PublicAccount; deskJson: string }
        | { ok: false; error: string }
      >(async (store) => {
        const row = store.accounts[email];
        if (!row || !(await verifyPassword(data.password, row.password_hash))) {
          return {
            dirty: false,
            result: { ok: false, error: "Email or password does not match an account." },
          };
        }

        let dirty = false;
        let desk = store.deskStates[email]?.data;
        if (!desk) {
          desk = buildFreshDeskData(
            `${row.first_name} ${row.last_name}`.trim(),
            row.email,
            row.created_at,
          );
          store.deskStates[email] = {
            owner_key: email,
            data: desk,
            updated_at: new Date().toISOString(),
          };
          dirty = true;
        }

        return {
          dirty,
          result: {
            ok: true as const,
            account: { first: row.first_name, last: row.last_name, email: row.email },
            deskJson: JSON.stringify(desk),
          },
        };
      });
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
      if (!error) return { exists: Boolean(row) };
      if (!isMissingTableError(error.code, error.message)) return { exists: false };
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ email: string }>`
        SELECT email FROM tradebot_accounts WHERE email = ${email} LIMIT 1
      `;
      return { exists: rows.length > 0 };
    }

    return withLocalStore((store) => ({
      dirty: false,
      result: { exists: Boolean(store.accounts[email]) },
    }));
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
      if (!error) return { ok: Array.isArray(updated) && updated.length > 0 };
      if (!isMissingTableError(error.code, error.message)) return { ok: false };
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ email: string }>`
        UPDATE tradebot_accounts
        SET password_hash = ${passwordHash}, updated_at = now()
        WHERE email = ${email}
        RETURNING email
      `;
      return { ok: rows.length > 0 };
    }

    return withLocalStore<{ ok: boolean }>((store) => {
      const existing = store.accounts[email];
      if (!existing) {
        return { dirty: false, result: { ok: false } };
      }
      existing.password_hash = passwordHash;
      existing.updated_at = new Date().toISOString();
      return { dirty: true, result: { ok: true } };
    });
  });

export const getEarningScheduleStatusFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string }) => input)
  .handler(async ({ data }) => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    if (!ownerKey) return { ok: false as const, error: "Account email is required." };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    if (!supabase) return { ok: false as const, error: "Authoritative schedule service is unavailable." };

    const { error: releaseCheckError } = await supabase.rpc("tradebot_release_due_earnings");
    if (releaseCheckError) return { ok: false as const, error: releaseCheckError.message };

    const [deskRes, adminRes, releaseRes, claimRes] = await Promise.all([
      supabase.from("tradebot_desk_states").select("data").eq("owner_key", ownerKey).maybeSingle<{ data: unknown }>(),
      supabase.from("tradebot_admin_states").select("data").eq("id", "default").maybeSingle<{ data: unknown }>(),
      supabase.from("tradebot_earning_releases")
        .select("id, amount_cents, scheduled_for, released_at")
        .eq("owner_key", ownerKey)
        .eq("status", "released")
        .is("claimed_at", null)
        .order("scheduled_for", { ascending: true })
        .limit(1)
        .maybeSingle<{ id: string; amount_cents: number; scheduled_for: string; released_at: string }>(),
      supabase.from("tradebot_earning_releases")
        .select("claimed_at")
        .eq("owner_key", ownerKey)
        .eq("status", "claimed")
        .order("claimed_at", { ascending: false })
        .limit(1)
        .maybeSingle<{ claimed_at: string }>(),
    ]);

    if (deskRes.error) return { ok: false as const, error: deskRes.error.message };
    if (adminRes.error) return { ok: false as const, error: adminRes.error.message };
    if (releaseRes.error && !isMissingTableError(releaseRes.error.code, releaseRes.error.message)) {
      return { ok: false as const, error: releaseRes.error.message };
    }
    if (claimRes.error && !isMissingTableError(claimRes.error.code, claimRes.error.message)) {
      return { ok: false as const, error: claimRes.error.message };
    }

    const desk = parseJsonData<StoredDeskData>(deskRes.data?.data);
    const admin = parseJsonData<{
      settings?: { globalEarningSchedule?: {
        enabled?: boolean;
        frequency?: "daily" | "every_n_days" | "weekly";
        intervalDays?: number;
        weekday?: number;
        payoutTimeWAT?: string;
      }};
      levels?: Array<{ id?: number; useGlobalEarningSchedule?: boolean; earningSchedule?: {
        mode?: "once_daily" | "times_per_day" | "unlimited";
        payoutTimeWAT?: string;
        payoutTimesWAT?: string[];
        intervalMinutes?: number;
      }}>;
    }>(adminRes.data?.data);

    const cycle = desk?.cycle;
    if (!cycle || cycle.status !== "active") return { ok: true as const, active: false as const };

    const level = (admin?.levels ?? []).find((item) => Number(item.id) === Number(cycle.level));
    const global = admin?.settings?.globalEarningSchedule;
    const useGlobal = global?.enabled === true && level?.useGlobalEarningSchedule !== false;
    const debugEnabled = Boolean(desk?.debugEarningEnabled);
    const debugIntervalSeconds = Math.max(1, Math.floor(desk?.debugEarningIntervalSeconds ?? 86400));
    const serverNow = new Date();

    const watParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(serverNow);
    const watPart = (type: string) => Number(watParts.find((part) => part.type === type)?.value ?? 0);
    const watYear = watPart("year");
    const watMonth = watPart("month");
    const watDay = watPart("day");
    const watHour = watPart("hour");
    const watMinute = watPart("minute");
    const watSecond = watPart("second");
    const watNow = new Date(Date.UTC(watYear, watMonth - 1, watDay, watHour, watMinute, watSecond));

    if (releaseRes.data) {
      const payoutTimeWAT = releaseRes.data.scheduled_for
        ? new Date(releaseRes.data.scheduled_for).toLocaleTimeString("en-US", {
            timeZone: "Africa/Lagos",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })
        : (global?.payoutTimeWAT ?? level?.earningSchedule?.payoutTimeWAT ?? "18:00");

      return {
        ok: true as const,
        active: true as const,
        ready: true as const,
        releasedAmountCents: Number(releaseRes.data.amount_cents),
        releaseId: releaseRes.data.id,
        releasedAt: releaseRes.data.released_at,
        serverNow: serverNow.toISOString(),
        watNow: watNow.toISOString(),
        nextAtWAT: releaseRes.data.scheduled_for,
        label: debugEnabled ? `Debug · every ${debugIntervalSeconds}s` : "Ready to collect",
        usingGlobal: useGlobal,
        payoutTimeWAT,
        secondsUntil: 0,
      };
    }

    if (debugEnabled) {
      const lastClaimedAt = claimRes.data?.claimed_at ? new Date(claimRes.data.claimed_at) : null;
      const next = lastClaimedAt
        ? new Date(lastClaimedAt.getTime() + debugIntervalSeconds * 1000)
        : serverNow;

      return {
        ok: true as const,
        active: true as const,
        ready: false as const,
        releasedAmountCents: 0,
        releaseId: null,
        releasedAt: null,
        serverNow: serverNow.toISOString(),
        watNow: watNow.toISOString(),
        nextAtWAT: next.toISOString(),
        label: `Debug · every ${debugIntervalSeconds}s`,
        usingGlobal: false,
        payoutTimeWAT: next.toLocaleTimeString("en-US", {
          timeZone: "Africa/Lagos",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
        secondsUntil: Math.max(0, Math.ceil((next.getTime() - serverNow.getTime()) / 1000)),
      };
    }

    const payoutTimeWAT = String(
      useGlobal ? (global?.payoutTimeWAT ?? "18:00") : (level?.earningSchedule?.payoutTimeWAT ?? "18:00"),
    );
    const [hoursRaw, minutesRaw] = payoutTimeWAT.split(":").map(Number);
    const safeHours = Number.isFinite(hoursRaw) ? Math.max(0, Math.min(23, hoursRaw)) : 18;
    const safeMinutes = Number.isFinite(minutesRaw) ? Math.max(0, Math.min(59, minutesRaw)) : 0;

    const next = new Date(watNow);
    next.setSeconds(0, 0);
    next.setHours(safeHours, safeMinutes, 0, 0);

    let label = "Daily";

    if (useGlobal && global?.frequency === "every_n_days") {
      const interval = Math.max(1, Math.floor(Number(global.intervalDays ?? 2)));
      const anchor = new Date(new Date(cycle.startedAt).toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
      const anchorDate = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
      const currentDate = new Date(watNow.getFullYear(), watNow.getMonth(), watNow.getDate());
      const daysSince = Math.max(0, Math.floor((currentDate.getTime() - anchorDate.getTime()) / 86400000));
      const remainder = daysSince % interval;
      if (remainder !== 0 || next.getTime() <= watNow.getTime()) {
        next.setDate(next.getDate() + (remainder === 0 ? interval : interval - remainder));
      }
      label = `Every ${interval} days`;
    } else if (useGlobal && global?.frequency === "weekly") {
      const configuredIso = Math.max(1, Math.min(7, Number(global.weekday ?? 1)));
      const currentIso = watNow.getDay() === 0 ? 7 : watNow.getDay();
      let delta = (configuredIso - currentIso + 7) % 7;
      if (delta === 0 && next.getTime() <= watNow.getTime()) delta = 7;
      next.setDate(next.getDate() + delta);
      label = "Weekly";
    } else if (!useGlobal && level?.earningSchedule?.mode === "times_per_day") {
      const times = (level.earningSchedule?.payoutTimesWAT ?? [])
        .map((value) => value.split(":").map(Number))
        .filter(([h, m]) => Number.isFinite(h) && Number.isFinite(m))
        .map(([h, m]) => ({ h, m }))
        .sort((a, b) => a.h * 60 + a.m - (b.h * 60 + b.m));
      const future = times.find((time) => {
        const candidate = new Date(watNow);
        candidate.setSeconds(0, 0);
        candidate.setHours(time.h, time.m, 0, 0);
        return candidate.getTime() > watNow.getTime();
      });
      if (future) {
        next.setHours(future.h, future.m, 0, 0);
      } else if (times[0]) {
        next.setDate(next.getDate() + 1);
        next.setHours(times[0].h, times[0].m, 0, 0);
      }
      label = "Multiple times per day";
    } else if (!useGlobal && level?.earningSchedule?.mode === "unlimited") {
      const interval = Math.max(1, Number(level.earningSchedule?.intervalMinutes ?? 60));
      next.setTime(watNow.getTime() + interval * 60000);
      label = `Every ${interval} minutes`;
    } else if (next.getTime() <= watNow.getTime()) {
      next.setDate(next.getDate() + 1);
    }

    return {
      ok: true as const,
      active: true as const,
      ready: false as const,
      releasedAmountCents: 0,
      releaseId: null,
      releasedAt: null,
      serverNow: serverNow.toISOString(),
      watNow: watNow.toISOString(),
      nextAtWAT: next.toISOString(),
      label,
      usingGlobal: useGlobal,
      payoutTimeWAT: `${String(safeHours).padStart(2, "0")}:${String(safeMinutes).padStart(2, "0")}`,
      secondsUntil: Math.max(0, Math.ceil((next.getTime() - watNow.getTime()) / 1000)),
    };
  });

export const claimCyclePayoutFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string }) => input)
  .handler(async ({ data }) => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    if (!ownerKey) return { ok: false as const, error: "Account email is required." };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return { ok: false as const, error: "Authoritative settlement service is unavailable." };
    }

    // Cron is the authoritative scheduler, but a claim request also performs
    // an immediate idempotent release check so a user never waits for the next
    // minute tick after the configured earning time has passed.
    const { error: releaseCheckError } = await supabase.rpc("tradebot_release_due_earnings");
    if (releaseCheckError) {
      return { ok: false as const, error: releaseCheckError.message };
    }

    const { data: result, error } = await supabase.rpc("tradebot_claim_earning_release", {
      p_owner_key: ownerKey,
    });
    if (error) return { ok: false as const, error: error.message };

    const payload = result as {
      ok?: boolean;
      error?: string;
      releaseId?: string;
      amountCents?: number;
      claimedAt?: string;
      withdrawableCents?: number;
      daysLeft?: number;
      expired?: boolean;
      secondsUntil?: number;
    };

    if (!payload.ok) {
      return {
        ok: false as const,
        error: payload.error || "No released earning is ready to collect.",
      };
    }

    return {
      ok: true as const,
      income: Number(payload.amountCents || 0),
      releaseId: payload.releaseId,
      claimedAt: payload.claimedAt,
      withdrawableCents: Number(payload.withdrawableCents || 0),
      expired: Boolean(payload.expired),
      daysLeft: Number(payload.daysLeft ?? 0),
    };
  });

export const mutateDeskStateFn = createServerFn({ method: "POST" })
  .validator(
    (input: {
      ownerKey: string;
      action: "claimBonusTrade" | "activate" | "addFunds" | "claimMilestone" | "claimTask" | "creditDay" | "endCycle" | "checkIn";
      levelId?: number;
      amountCents?: number;
      milestoneId?: string;
      taskId?: string;
      source?: string;
    }) => input,
  )
  .handler(async ({ data }) => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    if (!ownerKey) return { ok: false as const, error: "Account is required." };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    const loadDesk = async () => {
      if (supabase) {
        const { data: row, error } = await supabase
          .from("tradebot_desk_states")
          .select("data")
          .eq("owner_key", ownerKey)
          .maybeSingle<{ data: unknown }>();
        if (error) throw new Error(error.message);
        const desk = parseJsonData<StoredDeskData>(row?.data);
        if (!desk) throw new Error("Account state was not found.");
        return desk;
      }
      const pgSql = await getPostgresSql();
      if (!pgSql) throw new Error("Authoritative database is unavailable.");
      const rows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_desk_states WHERE owner_key = ${ownerKey} LIMIT 1
      `;
      const desk = parseJsonData<StoredDeskData>(rows[0]?.data);
      if (!desk) throw new Error("Account state was not found.");
      return desk;
    };

    const loadAdminConfig = async () => {
      if (supabase) {
        const { data: row, error } = await supabase
          .from("tradebot_admin_states")
          .select("data")
          .eq("id", "default")
          .maybeSingle<{ data: unknown }>();
        if (!error) return parseJsonData<Record<string, unknown>>(row?.data) ?? {};
      }
      const pgSql = await getPostgresSql();
      if (!pgSql) return {};
      const rows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
      `;
      return parseJsonData<Record<string, unknown>>(rows[0]?.data) ?? {};
    };

    try {
      const desk = await loadDesk();
      const admin = await loadAdminConfig();
      const levels = Array.isArray(admin.levels) && admin.levels.length ? admin.levels as any[] : DEFAULT_LEVELS;
      const save = async () => {
        if (supabase) {
          const { error } = await supabase.from("tradebot_desk_states").upsert(
            { owner_key: ownerKey, data: desk, updated_at: now },
            { onConflict: "owner_key" },
          );
          if (error) throw new Error(error.message);
          await syncLedgerTransactionsSupabase(supabase, ownerKey, desk.ledger);
        } else {
          const pgSql = await getPostgresSql();
          if (!pgSql) throw new Error("Authoritative database is unavailable.");
          await pgSql`
            INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
            VALUES (${ownerKey}, ${JSON.stringify(desk)}::jsonb, now())
            ON CONFLICT (owner_key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
          `;
          await syncLedgerTransactionsPg(pgSql, ownerKey, desk.ledger);
        }
      };

      if (desk.status === "Blocked" && data.action !== "checkIn") {
        return { ok: false as const, error: "Your account is currently restricted." };
      }

      if (data.action === "addFunds") {
        const amount = Math.round(Number(data.amountCents) || 0);
        if (amount < 1000) return { ok: false as const, error: "Minimum deposit is $10.00." };
        if (amount > 5_000_000) return { ok: false as const, error: "Maximum single deposit is $50,000." };
        const nextTrading = (desk.tradingCents ?? 0) + amount;
        const currentLevels = levels.length ? levels : DEFAULT_LEVELS;
        const autoUnlocked = currentLevels.reduce(
          (max: number, level: any) => nextTrading >= Number(level.minCents ?? 0) ? Math.max(max, Number(level.id)) : max,
          Number(desk.unlockedThrough ?? 0),
        );
        desk.tradingCents = nextTrading;
        desk.depositTaskCents = Math.min(50000, (desk.depositTaskCents ?? 0) + amount);
        desk.unlockedThrough = autoUnlocked as LevelId;
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "deposit",
          amountCents: amount,
          source: String(data.source || "Account Deposit"),
        }, ...(desk.ledger ?? [])];
        await save();
        return { ok: true as const, amountCents: amount, json: JSON.stringify(desk) };
      }

      if (data.action === "claimBonusTrade") {
        if (desk.bonusTradeClaimed) return { ok: false as const, error: "Level 0 Welcome Bonus Trade has already been claimed." };
        if (desk.cycle?.status === "active") return { ok: false as const, error: "A trading cycle is currently running. Please wait for it to finish." };
        const level0 = levels.find((l: any) => Number(l.id) === 0) ?? DEFAULT_LEVELS[0];
        const giftCents = Math.max(0, Number(level0.bonusGiftCents ?? 1000));
        desk.bonusTradeClaimed = true;
        desk.tradingCents = (desk.tradingCents ?? 0) + giftCents;
        desk.unlockedThrough = Math.max(Number(desk.unlockedThrough ?? 0), 0) as LevelId;
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "deposit",
          amountCents: giftCents,
          source: `Level 0 Welcome Bonus Gift (${(giftCents / 100).toFixed(2)}) — ready for Auto Trade`,
        }, ...(desk.ledger ?? [])];
        await save();
        return { ok: true as const, amountCents: giftCents, json: JSON.stringify(desk) };
      }

      if (data.action === "activate") {
        const levelId = Number(data.levelId);
        const amount = Math.round(Number(data.amountCents) || 0);
        const level = levelById(levelId, levels as any);
        const unlocked = level.id === 0 || level.id <= Number(desk.unlockedThrough ?? 0) || (desk.tradingCents ?? 0) >= level.minCents;
        if (!unlocked) return { ok: false as const, error: "Deposit enough funds or complete the previous level to unlock this plan." };
        const effectiveMax = level.id === 0 ? Math.max(level.maxCents ?? 0, level.bonusGiftCents ?? 0) : level.maxCents;
        if (!Number.isFinite(amount) || amount <= 0) return { ok: false as const, error: "Enter an amount." };
        if (amount < level.minCents || (effectiveMax != null && amount > effectiveMax)) return { ok: false as const, error: "Amount is outside this plan range." };
        if (amount > (desk.tradingCents ?? 0)) return { ok: false as const, error: "Trading balance does not cover this amount." };
        const started = new Date(now);
        const cycle: Cycle = {
          id: `cyc_${Date.now().toString(36)}`,
          level: level.id,
          amountCents: amount,
          rateBps: level.rateBps,
          startedAt: started.toISOString(),
          endsAt: addDays(started, level.durationDays).toISOString(),
          daysLeft: level.durationDays,
          status: "active",
        };
        desk.tradingCents = (desk.tradingCents ?? 0) - amount;
        desk.cycle = cycle;
        desk.unlockedThrough = Math.max(Number(desk.unlockedThrough ?? 0), level.id) as LevelId;
        desk.accrualCents = 0;
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "activation",
          amountCents: -amount,
          source: `${level.name} started`,
        }, ...(desk.ledger ?? [])];
        await save();
        return { ok: true as const, json: JSON.stringify(desk) };
      }

      if (data.action === "claimMilestone") {
        const cfg = (admin.referralConfig ?? {}) as any;
        const milestones = Array.isArray(cfg.milestones) && cfg.milestones.length ? cfg.milestones : [];
        const active = milestones.filter((m: any) => m.status === "active").sort((a: any,b: any) => Number(a.count)-Number(b.count));
        const claimedIds = Array.isArray(desk.claimedMilestoneIds) ? desk.claimedMilestoneIds : [];
        const target = data.milestoneId ? active.find((m: any) => m.id === data.milestoneId) : active.find((m: any) => !claimedIds.includes(m.id));
        if (!target) return { ok: false as const, error: "No eligible milestone found." };
        if (claimedIds.includes(target.id)) return { ok: false as const, error: "This milestone reward has already been claimed." };
        const activeReferrals = (desk.referrals ?? []).filter((r) => r.status === "active");
        const targetIndex = active.findIndex((m: any) => m.id === target.id);
        const consumedBefore = active.slice(0, Math.max(0, targetIndex)).reduce((sum: number, m: any) => sum + Number(m.count || 0), 0);
        const progress = Math.max(0, activeReferrals.length - consumedBefore);
        if (progress < Number(target.count || 0)) return { ok: false as const, error: `Requires ${target.count} additional active referral${Number(target.count) === 1 ? "" : "s"} for this milestone.` };
        const fallbackLevelCents = desk.cycle?.amountCents || Number((levels.find((l: any) => Number(l.id) === 1)?.minCents) ?? 0);
        const rewardCents = Math.max(0, computeMilestoneRewardCents(target, activeReferrals, fallbackLevelCents));
        if (rewardCents <= 0) return { ok: false as const, error: "Reward amount is not configured yet." };
        desk.milestoneClaimed = true;
        desk.claimedMilestoneIds = [...claimedIds, target.id];
        desk.withdrawableCents = (desk.withdrawableCents ?? 0) + rewardCents;
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "referral",
          amountCents: rewardCents,
          source: `Milestone bonus: ${target.title}`,
        }, ...(desk.ledger ?? [])];
        await save();
        return { ok: true as const, amountCents: rewardCents, title: target.title, json: JSON.stringify(desk) };
      }

      if (data.action === "claimTask") {
        const taskId = String(data.taskId || "");
        const claimed = Array.isArray(desk.completedTaskIds) ? desk.completedTaskIds : [];
        if (claimed.includes(taskId)) return { ok: false as const, error: "Task reward already claimed." };
        const hasActivated = Boolean(desk.cycle) || (desk.ledger ?? []).some((e) => e.kind === "activation");
        const referrals = (desk.referrals ?? []).filter((r) => r.status === "active").length;
        const depositTask = Number(desk.depositTaskCents ?? 0);
        const defs: Record<string, { eligible: boolean; rewardCents: number; source: string }> = {
          volume: { eligible: hasActivated, rewardCents: 2000, source: "Task Bonus: Trading Activation" },
          referral: { eligible: referrals >= 3, rewardCents: 1500, source: "Task Bonus: 3 Referrals" },
          deposit: { eligible: depositTask >= 50000, rewardCents: 2500, source: "Task Bonus: Deposit Level Up" },
        };
        const def = defs[taskId];
        if (!def) return { ok: false as const, error: "Task not found." };
        if (!def.eligible) return { ok: false as const, error: "Complete the task target first before claiming." };
        desk.completedTaskIds = [...claimed, taskId];
        desk.tradingCents = (desk.tradingCents ?? 0) + def.rewardCents;
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "deposit",
          amountCents: def.rewardCents,
          source: def.source,
        }, ...(desk.ledger ?? [])];
        await save();
        return { ok: true as const, amountCents: def.rewardCents, source: def.source, json: JSON.stringify(desk) };
      }

      if (data.action === "creditDay") {
        if (!desk.cycle || desk.cycle.status !== "active") return { ok: false as const, error: "No cycle is running." };
        const income = dailyIncome(desk.cycle.amountCents, desk.cycle.rateBps);
        const daysLeft = desk.cycle.daysLeft - 1;
        const expired = daysLeft <= 0;
        desk.withdrawableCents = (desk.withdrawableCents ?? 0) + income;
        desk.accrualCents = 0;
        desk.unlockedThrough = (expired ? Math.max(Number(desk.unlockedThrough ?? 0), desk.cycle.level + 1) : Number(desk.unlockedThrough ?? 0)) as LevelId;
        desk.cycle = expired ? { ...desk.cycle, status: "expired", daysLeft: 0 } : { ...desk.cycle, daysLeft };
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "income",
          amountCents: income,
          source: `${levelById(desk.cycle.level, levels as any).name} daily income`,
        }, ...(desk.ledger ?? [])];
        await save();
        return { ok: true as const, income, expired, json: JSON.stringify(desk) };
      }

      if (data.action === "endCycle") {
        if (!desk.cycle || desk.cycle.status !== "active") return { ok: false as const, error: "No cycle is running." };
        desk.cycle = { ...desk.cycle, status: "expired", daysLeft: 0 };
        desk.accrualCents = 0;
        desk.unlockedThrough = Math.max(Number(desk.unlockedThrough ?? 0), desk.cycle.level + 1) as LevelId;
        await save();
        return { ok: true as const, json: JSON.stringify(desk) };
      }

      if (data.action === "checkIn") {
        const today = now.slice(0, 10);
        if (desk.checkedInDate === today) return { ok: false as const, error: "Already checked in today." };

        const configured = (admin.dailyCheckIn as any) ?? DEFAULT_DAILY_CHECK_IN;
        const rewards = Array.isArray(configured?.days)
          ? configured.days
              .map((item: any) => ({ day: Math.max(1, Math.floor(Number(item?.day) || 0)), amountCents: Math.max(0, Math.round(Number(item?.amountCents) || 0)) }))
              .filter((item: any) => item.day > 0 && item.amountCents > 0)
              .sort((x: any, y: any) => x.day - y.day)
          : DEFAULT_DAILY_CHECK_IN.days;
        if (configured?.enabled === false || rewards.length === 0) {
          return { ok: false as const, error: "Daily check-in is currently unavailable." };
        }

        const previousDate = desk.checkedInDate;
        const previousDay = Math.max(0, Number(desk.checkInDay || 0));
        const yesterdayDate = new Date(now);
        yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
        const yesterday = yesterdayDate.toISOString().slice(0, 10);
        const maxDay = rewards[rewards.length - 1].day;
        const nextDay = previousDate === yesterday && previousDay > 0 && previousDay < maxDay ? previousDay + 1 : 1;
        const reward = rewards.find((item: any) => item.day === nextDay) ?? rewards[0];

        desk.checkedInDate = today;
        desk.checkInDay = reward.day;
        desk.withdrawableCents = (desk.withdrawableCents ?? 0) + reward.amountCents;
        desk.ledger = [{
          id: `led_${Date.now().toString(36)}`,
          createdAt: now,
          status: "completed",
          kind: "income",
          amountCents: reward.amountCents,
          source: `Daily Check-In · Day ${reward.day}`,
        }, ...(desk.ledger ?? [])];

        await save();
        return { ok: true as const, amountCents: reward.amountCents, day: reward.day, json: JSON.stringify(desk) };
      }

      return { ok: false as const, error: "Unsupported server mutation." };
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "Authoritative update failed." };
    }
  });

export const loadDeskStateFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string }) => input)
  .handler(async ({ data }): Promise<{ json: string | null }> => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    if (!ownerKey) return { json: null };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_desk_states")
        .select("data")
        .eq("owner_key", ownerKey)
        .maybeSingle<{ data: unknown }>();
      if (!error) {
        if (!row) return { json: null };
        return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
      }
      if (!isMissingTableError(error.code, error.message)) return { json: null };
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_desk_states WHERE owner_key = ${ownerKey} LIMIT 1
      `;
      const row = rows[0];
      if (!row) return { json: null };
      return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
    }

    return withLocalStore((store) => {
      const row = store.deskStates[ownerKey];
      return {
        dirty: false,
        result: { json: row ? JSON.stringify(row.data) : null },
      };
    });
  });

function computeReferralRewardCents(
  adminConfig: { referralConfig?: { rewardType?: "fixed" | "percentage"; rewardValue?: number } } | null,
  qualifyingAmountCents: number,
): number {
  const rewardType = adminConfig?.referralConfig?.rewardType ?? "fixed";
  const rewardVal = adminConfig?.referralConfig?.rewardValue ?? 10;
  return rewardType === "percentage"
    ? Math.max(0, Math.round((qualifyingAmountCents * rewardVal) / 100))
    : Math.max(0, Math.round(rewardVal * 100));
}

async function checkAndRewardReferrerOnDeposit(
  depositorEmail: string,
  options: { depositAmountCents: number; activatedLevelCents: number; activatedLevelName?: string },
) {
  const { depositAmountCents, activatedLevelCents, activatedLevelName } = options;
  if (depositAmountCents <= 0 && activatedLevelCents <= 0) return;

  try {
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: userAcc, error: accErr } = await supabase
        .from("tradebot_accounts")
        .select("first_name, last_name, referred_by")
        .eq("email", depositorEmail)
        .maybeSingle<{ first_name: string; last_name: string; referred_by: string | null }>();

      if (!accErr) {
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
        if (rewardType === "percentage" && activatedLevelCents <= 0) {
          return;
        }
        const basisCents = activatedLevelCents > 0 ? activatedLevelCents : depositAmountCents;
        const rewardCents = computeReferralRewardCents(adminConfig, basisCents);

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
              depositCents: depositAmountCents || basisCents,
              ...(activatedLevelCents > 0 ? { activatedLevelCents } : {}),
              ...(activatedLevelName ? { activatedLevelName } : {}),
            };
          }
          return r;
        });

        if (!modified) return;

        const now = new Date().toISOString();
        const levelSuffix = activatedLevelName ? ` · ${activatedLevelName}` : "";
        const ledgerEntry: LedgerEntry = {
          id: `led_ref_${Date.now().toString(36)}`,
          kind: "referral",
          amountCents: rewardCents,
          status: "completed",
          source: `Referral commission (${userAcc.first_name} ${userAcc.last_name}${levelSuffix})`,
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
        return;
      }
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const userRows = await pgSql<{
        first_name: string;
        last_name: string;
        referred_by: string | null;
      }>`
        SELECT first_name, last_name, referred_by FROM tradebot_accounts WHERE email = ${depositorEmail} LIMIT 1
      `;
      const userAcc = userRows[0];
      if (!userAcc?.referred_by) return;

      const refRows = await pgSql<{ email: string }>`
        SELECT email FROM tradebot_accounts WHERE referral_code = ${userAcc.referred_by.toUpperCase()} LIMIT 1
      `;
      const refAcc = refRows[0];
      if (!refAcc?.email) return;

      const adminRows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
      `;
      const adminConfig = parseJsonData<{
        referralConfig?: {
          rewardType?: "fixed" | "percentage";
          rewardValue?: number;
        };
      }>(adminRows[0]?.data);
      const rewardType = adminConfig?.referralConfig?.rewardType ?? "fixed";
      if (rewardType === "percentage" && activatedLevelCents <= 0) {
        return;
      }
      const basisCents = activatedLevelCents > 0 ? activatedLevelCents : depositAmountCents;
      const rewardCents = computeReferralRewardCents(adminConfig, basisCents);

      const deskRows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_desk_states WHERE owner_key = ${refAcc.email} LIMIT 1
      `;
      const desk = parseJsonData<StoredDeskData>(deskRows[0]?.data);
      if (!desk || !Array.isArray(desk.referrals)) return;

      let modified = false;
      const updatedReferrals = desk.referrals.map((r) => {
        if (r.email === depositorEmail && r.status === "pending_deposit") {
          modified = true;
          return {
            ...r,
            status: "active" as const,
            rewardCents,
            depositCents: depositAmountCents || basisCents,
            ...(activatedLevelCents > 0 ? { activatedLevelCents } : {}),
            ...(activatedLevelName ? { activatedLevelName } : {}),
          };
        }
        return r;
      });
      if (!modified) return;

      const now = new Date().toISOString();
      const levelSuffix = activatedLevelName ? ` · ${activatedLevelName}` : "";
      const ledgerEntry: LedgerEntry = {
        id: `led_ref_${Date.now().toString(36)}`,
        kind: "referral",
        amountCents: rewardCents,
        status: "completed",
        source: `Referral commission (${userAcc.first_name} ${userAcc.last_name}${levelSuffix})`,
        createdAt: now,
      };
      const updatedDesk: StoredDeskData = {
        ...desk,
        withdrawableCents: (desk.withdrawableCents ?? 0) + rewardCents,
        referrals: updatedReferrals,
        ledger: [ledgerEntry, ...(desk.ledger ?? [])],
      };
      const updatedJson = JSON.stringify(updatedDesk);
      await pgSql`
        UPDATE tradebot_desk_states
        SET data = ${updatedJson}::jsonb, updated_at = now()
        WHERE owner_key = ${refAcc.email}
      `;
      await pgSql`
        UPDATE tradebot_referrals
        SET status = 'active', reward_cents = ${rewardCents}
        WHERE referrer_email = ${refAcc.email} AND referred_email = ${depositorEmail}
      `;
      await syncLedgerTransactionsPg(pgSql, refAcc.email, [ledgerEntry]);
      return;
    }

    await withLocalStore((store) => {
      const userAcc = store.accounts[depositorEmail];
      if (!userAcc?.referred_by) return { dirty: false, result: undefined };

      const targetCode = userAcc.referred_by.toUpperCase();
      const refAcc = Object.values(store.accounts).find(
        (acc) => acc.referral_code?.toUpperCase() === targetCode && acc.email !== depositorEmail,
      );
      if (!refAcc) return { dirty: false, result: undefined };

      const deskRow = store.deskStates[refAcc.email];
      if (!deskRow || !Array.isArray(deskRow.data?.referrals)) {
        return { dirty: false, result: undefined };
      }

      const adminConfig = store.adminState as {
        referralConfig?: {
          rewardType?: "fixed" | "percentage";
          rewardValue?: number;
        };
      } | null;
      const rewardType = adminConfig?.referralConfig?.rewardType ?? "fixed";
      if (rewardType === "percentage" && activatedLevelCents <= 0) {
        return { dirty: false, result: undefined };
      }
      const basisCents = activatedLevelCents > 0 ? activatedLevelCents : depositAmountCents;
      const rewardCents = computeReferralRewardCents(adminConfig, basisCents);

      let modified = false;
      const updatedReferrals = deskRow.data.referrals.map((r) => {
        if (r.email === depositorEmail && r.status === "pending_deposit") {
          modified = true;
          return {
            ...r,
            status: "active" as const,
            rewardCents,
            depositCents: depositAmountCents || basisCents,
            ...(activatedLevelCents > 0 ? { activatedLevelCents } : {}),
            ...(activatedLevelName ? { activatedLevelName } : {}),
          };
        }
        return r;
      });
      if (!modified) return { dirty: false, result: undefined };

      const now = new Date().toISOString();
      const levelSuffix = activatedLevelName ? ` · ${activatedLevelName}` : "";
      const ledgerEntry: LedgerEntry = {
        id: `led_ref_${Date.now().toString(36)}`,
        kind: "referral",
        amountCents: rewardCents,
        status: "completed",
        source: `Referral commission (${userAcc.first_name} ${userAcc.last_name}${levelSuffix})`,
        createdAt: now,
      };
      deskRow.data = {
        ...deskRow.data,
        withdrawableCents: (deskRow.data.withdrawableCents ?? 0) + rewardCents,
        referrals: updatedReferrals,
        ledger: [ledgerEntry, ...(deskRow.data.ledger ?? [])],
      };
      deskRow.updated_at = now;

      for (const ref of Object.values(store.referrals)) {
        if (ref.referrer_email === refAcc.email && ref.referred_email === depositorEmail) {
          ref.status = "active";
          ref.reward_cents = rewardCents;
        }
      }
      syncLedgerTransactionsLocal(store, refAcc.email, [ledgerEntry]);
      return { dirty: true, result: undefined };
    });
  } catch {
    /* keep deposit save resilient if referral lookup encounters an error */
  }
}

export const saveDeskStateFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; json: string }) => input)
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    if (!ownerKey) return { ok: true };
    const parsed = JSON.parse(data.json) as StoredDeskData;

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    // Withdrawal tasks, receipts and pending withdrawal state are server-authoritative.
    // A browser snapshot must never be allowed to erase them when it is stale.
    if (supabase) {
      const { data: existingRow } = await supabase
        .from("tradebot_desk_states")
        .select("data")
        .eq("owner_key", ownerKey)
        .maybeSingle<{ data: unknown }>();
      const existing = parseJsonData<StoredDeskData>(existingRow?.data);
      if (existing) {
        // The browser is a reader of financial state, not the authority over it.
        // Preserve all server-owned fields so a stale/modified client snapshot
        // cannot overwrite balances, ledger entries, cycles, rewards or admin state.
        const authoritative = [
          "withdrawableCents",
          "tradingCents",
          "unlockedThrough",
          "cycle",
          "ledger",
          "referrals",
          "milestoneClaimed",
          "claimedMilestoneIds",
          "bonusTradeClaimed",
          "depositTaskCents",
          "completedTaskIds",
          "checkedInDate",
          "status",
          "vipOverride",
          "debugEarningEnabled",
          "debugEarningIntervalSeconds",
          "referralConfig",
          "pendingBonusTask",
          "withdrawalReceipts",
          "assignedWithdrawalTasks",
        ] as const;
        for (const key of authoritative) {
          if (existing[key] !== undefined) {
            (parsed as any)[key] = existing[key];
          }
        }
      }
    }

    let saved = false;
    if (supabase) {
      const { error } = await supabase.from("tradebot_desk_states").upsert(
        {
          owner_key: ownerKey,
          data: parsed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_key" },
      );
      if (!error) {
        await syncLedgerTransactionsSupabase(supabase, ownerKey, parsed.ledger);
        saved = true;
      }
    }

    if (!saved) {
      const pgSql = await getPostgresSql();
      if (pgSql) {
        const existingRows = await pgSql<{ data: unknown }>`
          SELECT data FROM tradebot_desk_states WHERE owner_key = ${ownerKey} LIMIT 1
        `;
        const existing = parseJsonData<StoredDeskData>(existingRows[0]?.data);
        if (existing) {
          const authoritative = [
            "withdrawableCents",
            "tradingCents",
            "unlockedThrough",
            "cycle",
            "ledger",
            "referrals",
            "milestoneClaimed",
            "claimedMilestoneIds",
            "bonusTradeClaimed",
            "depositTaskCents",
            "completedTaskIds",
            "checkedInDate",
            "status",
            "vipOverride",
            "debugEarningEnabled",
            "debugEarningIntervalSeconds",
            "referralConfig",
            "pendingBonusTask",
            "withdrawalReceipts",
            "assignedWithdrawalTasks",
          ] as const;
          for (const key of authoritative) {
            if (existing[key] !== undefined) (parsed as any)[key] = existing[key];
          }
        }
        await pgSql`
          INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
          VALUES (${ownerKey}, ${JSON.stringify(parsed)}::jsonb, now())
          ON CONFLICT (owner_key) DO UPDATE SET
            data = EXCLUDED.data,
            updated_at = now()
        `;
        await syncLedgerTransactionsPg(pgSql, ownerKey, parsed.ledger);
        saved = true;
      }
    }

    if (!saved) {
      await withLocalStore((store) => {
        store.deskStates[ownerKey] = {
          owner_key: ownerKey,
          data: parsed,
          updated_at: new Date().toISOString(),
        };
        syncLedgerTransactionsLocal(store, ownerKey, parsed.ledger);
        return { dirty: true, result: undefined };
      });
    }

    const latestDeposit = Array.isArray(parsed.ledger)
      ? parsed.ledger.find((e) => e.kind === "deposit" && e.status === "completed" && e.amountCents > 0)
      : undefined;
    const latestPaidActivation = Array.isArray(parsed.ledger)
      ? parsed.ledger.find(
          (e) =>
            e.kind === "activation" &&
            e.status === "completed" &&
            e.amountCents > 0 &&
            !e.source.startsWith("Level 0"),
        )
      : undefined;
    const paidCycleCents = parsed.cycle && parsed.cycle.level > 0 ? parsed.cycle.amountCents : 0;
    const activatedLevelCents = paidCycleCents > 0 ? paidCycleCents : Math.abs(latestPaidActivation?.amountCents ?? 0);
    const activatedLevelName = latestPaidActivation?.source?.replace(/ started$/i, "") ||
      (parsed.cycle && parsed.cycle.level > 0 ? `Level ${parsed.cycle.level}` : undefined);

    if ((latestDeposit?.amountCents ?? 0) > 0 || activatedLevelCents > 0) {
      await checkAndRewardReferrerOnDeposit(ownerKey, {
        depositAmountCents: latestDeposit?.amountCents ?? 0,
        activatedLevelCents,
        activatedLevelName,
      });
    }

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
      if (!error) {
        if (!row) return { json: null };
        return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
      }
      if (!isMissingTableError(error.code, error.message)) return { json: null };
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
      `;
      const row = rows[0];
      if (!row) return { json: null };
      return { json: typeof row.data === "string" ? row.data : JSON.stringify(row.data) };
    }

    return withLocalStore((store) => ({
      dirty: false,
      result: { json: store.adminState ? JSON.stringify(store.adminState) : null },
    }));
  },
);

export const loadPublicWithdrawalSettingsFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ settings: WithdrawalSettings }> => {
    const fallback: Omit<WithdrawalSettings, "minWithdrawCents"> = {
      gateMode: "minimum_level",
      minimumLevel: 1,
      networks: [
        { id: "trc20", name: "TRC20", addressPattern: "^T[1-9A-HJ-NP-Za-km-z]{33}$", enabled: true },
        { id: "bep20", name: "BEP20", addressPattern: "^0x[a-fA-F0-9]{40}$", enabled: true },
      ],
    };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_admin_states")
        .select("data")
        .eq("id", "default")
        .maybeSingle<{ data: unknown }>();
      if (!error) {
        const parsed = parseJsonData<{ settings?: Partial<WithdrawalSettings> }>(row?.data);
        const configured = parsed?.settings;
        if (configured) {
          const minWithdrawCents = Number(configured.minWithdrawCents);
          if (!Number.isFinite(minWithdrawCents) || minWithdrawCents < 0) {
            throw new Error("Minimum withdrawal is not configured by admin.");
          }
          return {
            settings: {
              ...fallback,
              minWithdrawCents,
              ...configured,
              bonusTask: (configured as any).bonusTask || null,
              networks: Array.isArray(configured.networks) && configured.networks.length
                ? configured.networks as WithdrawalSettings["networks"]
                : fallback.networks,
            },
          };
        }
      }
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ data: unknown }>`SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1`;
      const parsed = parseJsonData<{ settings?: Partial<WithdrawalSettings> }>(rows[0]?.data);
      const configured = parsed?.settings;
      if (configured) {
        const minWithdrawCents = Number(configured.minWithdrawCents);
        if (!Number.isFinite(minWithdrawCents) || minWithdrawCents < 0) {
          throw new Error("Minimum withdrawal is not configured by admin.");
        }
        return {
          settings: {
            ...fallback,
            minWithdrawCents,
            ...configured,
            networks: Array.isArray(configured.networks) && configured.networks.length
              ? configured.networks as WithdrawalSettings["networks"]
              : fallback.networks,
          },
        };
      }
    }

    return withLocalStore((store) => {
      const parsed = store.adminState as { settings?: Partial<WithdrawalSettings> } | null;
      const configured = parsed?.settings;
      if (!configured) throw new Error("Minimum withdrawal is not configured by admin.");
      const minWithdrawCents = Number(configured.minWithdrawCents);
      if (!Number.isFinite(minWithdrawCents) || minWithdrawCents < 0) {
        throw new Error("Minimum withdrawal is not configured by admin.");
      }
      return {
        dirty: false,
        result: {
          settings: {
            ...fallback,
            minWithdrawCents,
            ...configured,
                networks: Array.isArray(configured.networks) && configured.networks.length
                  ? configured.networks as WithdrawalSettings["networks"]
                  : fallback.networks,
              },
        },
      };
    });
  },
);

export const submitWithdrawalFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; amountCents: number; address: string; networkId: string; bonusPaymentTrackId?: string }) => input)
  .handler(async ({ data }): Promise<{ ok: true; id: string; amountCents: number } | { ok: false; error: string }> => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    const address = data.address.trim();
    const requestedAmountCents = Math.round(Number(data.amountCents));
    if (!ownerKey) return { ok: false, error: "Account email is required." };
    if (!Number.isFinite(requestedAmountCents) || requestedAmountCents <= 0) return { ok: false, error: "Enter a valid withdrawal amount." };
    if (!address) return { ok: false, error: "Enter your withdrawal address." };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    const loadConfig = async () => {
      const fallback: Omit<WithdrawalSettings, "minWithdrawCents"> = {
        gateMode: "minimum_level",
        minimumLevel: 1,
        networks: [
          { id: "trc20", name: "TRC20", addressPattern: "^T[1-9A-HJ-NP-Za-km-z]{33}$", enabled: true },
          { id: "bep20", name: "BEP20", addressPattern: "^0x[a-fA-F0-9]{40}$", enabled: true },
        ],
      };
      if (supabase) {
        const { data: row, error } = await supabase.from("tradebot_admin_states").select("data").eq("id", "default").maybeSingle<{ data: unknown }>();
        if (!error) {
          const parsed = parseJsonData<{ settings?: Partial<WithdrawalSettings> }>(row?.data);
          if (parsed?.settings) {
            const minWithdrawCents = Number(parsed.settings.minWithdrawCents);
            if (!Number.isFinite(minWithdrawCents) || minWithdrawCents < 0) {
              throw new Error("Minimum withdrawal is not configured by admin.");
            }
            return {
              ...fallback,
              minWithdrawCents,
              ...parsed.settings,
              networks: Array.isArray(parsed.settings.networks) && parsed.settings.networks.length
                ? parsed.settings.networks as WithdrawalSettings["networks"]
                : fallback.networks,
            };
          }
        }
      }
      throw new Error("Minimum withdrawal is not configured by admin.");
    };

    const settings = await loadConfig();
    const network = settings.networks.find((item) => item.id === data.networkId && item.enabled);
    if (!network) return { ok: false, error: "Selected withdrawal network is not available." };

    let addressMatches = false;
    try {
      addressMatches = new RegExp(network.addressPattern).test(address);
    } catch {
      return { ok: false, error: "This withdrawal network has an invalid validation rule." };
    }
    if (!addressMatches) {
      return { ok: false, error: `The address does not match the expected ${network.name} format.` };
    }

    if (supabase) {
      const { data: row, error } = await supabase.from("tradebot_desk_states").select("data").eq("owner_key", ownerKey).maybeSingle<{ data: unknown }>();
      if (!error) {
        const desk = parseJsonData<StoredDeskData>(row?.data);
        if (!desk) return { ok: false, error: "Account state was not found." };
        const minWithdrawCents = Math.max(0, Number(settings.minWithdrawCents));
        if (requestedAmountCents < minWithdrawCents) return { ok: false, error: `Minimum withdrawal is ${(minWithdrawCents / 100).toFixed(2)}.` };
        if (requestedAmountCents > (desk.withdrawableCents ?? 0)) return { ok: false, error: "Amount is above the withdrawable balance." };

        let rewardCents = 0;
        if (data.bonusPaymentTrackId) {
          const { data: payment, error: paymentError } = await supabase
            .from("tradebot_wesspay_deposits")
            .select("*")
            .eq("provider_track_id", data.bonusPaymentTrackId)
            .eq("owner_email", ownerKey)
            .maybeSingle();
          if (paymentError) return { ok: false, error: "Could not verify the withdrawal payment." };
          if (!payment || payment.purpose !== "withdrawal_fee" || payment.status !== "credited") {
            return { ok: false, error: "The withdrawal payment has not been confirmed yet." };
          }

          const bonusTask = (settings as any).bonusTask;
          const currentLevel = desk.cycle?.status === "active" ? desk.cycle.level : desk.unlockedThrough ?? 0;
          const applies = Boolean(
            bonusTask?.enabled &&
            Array.isArray(bonusTask.levels) &&
            bonusTask.levels.includes(currentLevel),
          );
          if (!applies) return { ok: false, error: "This withdrawal does not have an active payment requirement." };

          const totalDeposit = Array.isArray(desk.ledger)
            ? desk.ledger.filter((entry: any) => entry.kind === "deposit" && entry.status === "completed").reduce((sum: number, entry: any) => sum + Number(entry.amountCents || 0), 0)
            : 0;
          const trading = Number(desk.tradingCents || 0);
          const basisForPercent =
            bonusTask.percentBasis === "withdrawal_amount" ? requestedAmountCents :
            bonusTask.percentBasis === "current_balance" ? Number(desk.withdrawableCents || 0) :
            bonusTask.percentBasis === "total_trading" ? trading :
            totalDeposit;
          const expectedFee = bonusTask.amountType === "fixed"
            ? Math.max(0, Math.round(Number(bonusTask.fixedCents || 0)))
            : Math.max(0, Math.round((basisForPercent * Number(bonusTask.percent || 0)) / 100));
          const paidExpected = Math.max(0, Math.round(Number(payment.expected_amount_cents || 0)));
          if (paidExpected !== expectedFee) {
            return { ok: false, error: "The confirmed payment amount does not match this withdrawal requirement." };
          }

          const rewardBasis =
            bonusTask.rewardBasis === "total_deposit" ? totalDeposit :
            bonusTask.rewardBasis === "current_balance" ? Number(desk.withdrawableCents || 0) :
            bonusTask.rewardBasis === "total_trading" ? trading :
            requestedAmountCents;
          rewardCents = bonusTask.rewardType === "fixed"
            ? Math.max(0, Math.round(Number(bonusTask.rewardFixedCents || 0)))
            : Math.max(0, Math.round(rewardBasis * Number(bonusTask.rewardMultiplier || 1)));
        }

        const amountCents = requestedAmountCents + rewardCents;
        const currentLevel = desk.cycle?.status === "active" ? desk.cycle.level : desk.unlockedThrough ?? 0;
        const requiredLevel = settings.gateMode === "next_level" ? currentLevel + 1 : Math.max(0, settings.minimumLevel);
        if (currentLevel < requiredLevel) return { ok: false, error: settings.gateMode === "next_level" ? `Activate Level ${requiredLevel} before withdrawing.` : `Withdrawals require Level ${requiredLevel} or higher.` };
        const id = `wd_${Date.now().toString(36)}`;
        const entry: LedgerEntry = {
          id,
          createdAt: new Date().toISOString(),
          status: "pending",
          kind: "withdrawal",
          amountCents: -amountCents,
          source: "Withdrawal request",
          withdrawalAddress: address,
          withdrawalNetwork: network.name,
        };
        desk.withdrawableCents = Math.max(0, (desk.withdrawableCents ?? 0) - amountCents);
        desk.ledger = [entry, ...(desk.ledger ?? [])];
        await supabase.from("tradebot_desk_states").upsert({ owner_key: ownerKey, data: desk, updated_at: new Date().toISOString() }, { onConflict: "owner_key" });
        await syncLedgerTransactionsSupabase(supabase, ownerKey, desk.ledger);
        return { ok: true, id, amountCents };
      }
    }

    return { ok: false, error: "Authoritative withdrawal service is unavailable." };
  });

export const loadPublicLevelsFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ levelsJson: string | null; referralConfigJson: string | null; dailyCheckInJson: string | null; welcomeBonusCents: number | null }> => {
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_admin_states")
        .select("data")
        .eq("id", "default")
        .maybeSingle<{ data: unknown }>();
      if (!error) {
        const parsed = parseJsonData<{ levels?: unknown[]; referralConfig?: unknown; settings?: { dailyCheckIn?: unknown; welcomeBonusCents?: unknown } }>(row?.data);
        return {
          levelsJson:
            Array.isArray(parsed?.levels) && parsed.levels.length > 0
              ? JSON.stringify(parsed.levels)
              : null,
          referralConfigJson: parsed?.referralConfig ? JSON.stringify(parsed.referralConfig) : null,
          dailyCheckInJson: parsed?.settings?.dailyCheckIn ? JSON.stringify(parsed.settings.dailyCheckIn) : JSON.stringify(DEFAULT_DAILY_CHECK_IN),
          welcomeBonusCents: Number(
            parsed?.settings?.welcomeBonusCents ??
            (Array.isArray(parsed?.levels) ? (parsed.levels.find((level: any) => Number(level?.id) === 0) as any)?.bonusGiftCents : null) ??
            0,
          ),
        welcomeBonusCents: Number(
          parsed?.settings?.welcomeBonusCents ??
          (Array.isArray(parsed?.levels) ? (parsed.levels.find((level: any) => Number(level?.id) === 0) as any)?.bonusGiftCents : null) ??
          0,
        ),
          welcomeBonusCents: Number(
            parsed?.settings?.welcomeBonusCents ??
            (Array.isArray(parsed?.levels) ? (parsed.levels.find((level: any) => Number(level?.id) === 0) as any)?.bonusGiftCents : null) ??
            0,
          ),
        };
      }
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
      `;
      const parsed = parseJsonData<{ levels?: unknown[]; referralConfig?: unknown; settings?: { dailyCheckIn?: unknown; welcomeBonusCents?: unknown } }>(rows[0]?.data);
      return {
        levelsJson:
          Array.isArray(parsed?.levels) && parsed.levels.length > 0
            ? JSON.stringify(parsed.levels)
            : null,
        referralConfigJson: parsed?.referralConfig ? JSON.stringify(parsed.referralConfig) : null,
        dailyCheckInJson: parsed?.settings?.dailyCheckIn ? JSON.stringify(parsed.settings.dailyCheckIn) : JSON.stringify(DEFAULT_DAILY_CHECK_IN),
      };
    }

    return withLocalStore((store) => {
      const parsed = store.adminState as { levels?: unknown[]; referralConfig?: unknown; settings?: { dailyCheckIn?: unknown; welcomeBonusCents?: unknown } } | null;
      return {
        dirty: false,
        result: {
          levelsJson:
            Array.isArray(parsed?.levels) && parsed.levels.length > 0
              ? JSON.stringify(parsed.levels)
              : null,
          referralConfigJson: parsed?.referralConfig ? JSON.stringify(parsed.referralConfig) : null,
          dailyCheckInJson: parsed?.settings?.dailyCheckIn ? JSON.stringify(parsed.settings.dailyCheckIn) : JSON.stringify(DEFAULT_DAILY_CHECK_IN),
        },
      };
    });
  },
);

export const loadLeaderboardFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ ok: true; rows: Array<{ name: string; earningsCents: number; rank: number }> }> => {
    const rows: Array<{ name: string; earningsCents: number }> = [];

    const addDesk = (data: unknown) => {
      const desk = parseJsonData<StoredDeskData>(data);
      if (!desk) return;
      const earningsCents = Array.isArray(desk.ledger)
        ? desk.ledger
            .filter((entry) => entry.kind === "income" && entry.status === "completed")
            .reduce((sum, entry) => sum + Math.max(0, Number(entry.amountCents) || 0), 0)
        : 0;
      rows.push({
        name: desk.profile?.name?.trim() || "Trader",
        earningsCents,
      });
    };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data, error } = await supabase.from("tradebot_desk_states").select("data");
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<{ data: unknown }>) addDesk(row.data);
      }
    }

    if (rows.length === 0) {
      const pgSql = await getPostgresSql();
      if (pgSql) {
        const data = await pgSql<{ data: unknown }>`SELECT data FROM tradebot_desk_states`;
        for (const row of data) addDesk(row.data);
      }
    }

    if (rows.length === 0) {
      await withLocalStore((store) => {
        for (const row of Object.values(store.deskStates)) addDesk(row.data);
        return { dirty: false, result: undefined };
      });
    }

    rows.sort((a, b) => b.earningsCents - a.earningsCents);
    return {
      ok: true,
      rows: rows.slice(0, 3).map((row, index) => ({ ...row, rank: index + 1 })),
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
      const { error } = await supabase.from("tradebot_admin_states").upsert(
        {
          id: "default",
          data: parsed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
      if (!error) return { ok: true };
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      await pgSql`
        INSERT INTO tradebot_admin_states (id, data, updated_at)
        VALUES ('default', ${data.json}::jsonb, now())
        ON CONFLICT (id) DO UPDATE SET
          data = EXCLUDED.data,
          updated_at = now()
      `;
      return { ok: true };
    }

    await withLocalStore((store) => {
      store.adminState = parsed;
      return { dirty: true, result: undefined };
    });
    return { ok: true };
  });

export const loadAdminSnapshotFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ json: string }> => {
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();

    let accounts: Array<{ email: string; first_name: string; last_name: string; created_at: string }> =
      [];
    let deskRows: Array<{ owner_key: string; data: unknown; updated_at: string }> = [];
    let adminConfig: Record<string, unknown> = {};

    let loaded = false;
    if (supabase) {
      const [accRes, deskRes, adminRes] = await Promise.all([
        supabase
          .from("tradebot_accounts")
          .select("email, first_name, last_name, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("tradebot_desk_states").select("owner_key, data, updated_at"),
        supabase
          .from("tradebot_admin_states")
          .select("data")
          .eq("id", "default")
          .maybeSingle<{ data: unknown }>(),
      ]);
      if (!accRes.error) {
        accounts = (accRes.data ?? []) as typeof accounts;
        deskRows = (deskRes.data ?? []) as typeof deskRows;
        adminConfig = parseJsonData<Record<string, unknown>>(adminRes.data?.data) ?? {};
        loaded = true;
      }
    }

    if (!loaded) {
      const pgSql = await getPostgresSql();
      if (pgSql) {
        accounts = await pgSql<{
          email: string;
          first_name: string;
          last_name: string;
          created_at: string;
        }>`
          SELECT email, first_name, last_name, created_at FROM tradebot_accounts ORDER BY created_at DESC
        `;
        deskRows = await pgSql<{ owner_key: string; data: unknown; updated_at: string }>`
          SELECT owner_key, data, updated_at FROM tradebot_desk_states
        `;
        const adminRows = await pgSql<{ data: unknown }>`
          SELECT data FROM tradebot_admin_states WHERE id = 'default' LIMIT 1
        `;
        adminConfig = parseJsonData<Record<string, unknown>>(adminRows[0]?.data) ?? {};
        loaded = true;
      }
    }

    if (!loaded) {
      await withLocalStore((store) => {
        accounts = Object.values(store.accounts).sort((a, b) =>
          b.created_at.localeCompare(a.created_at),
        );
        deskRows = Object.values(store.deskStates).map((row) => ({
          owner_key: row.owner_key,
          data: row.data,
          updated_at: row.updated_at,
        }));
        adminConfig = store.adminState ?? {};
        return { dirty: false, result: undefined };
      });
    }

    const deskMap = new Map<string, { desk: StoredDeskData; updatedAt: string }>();
    for (const row of deskRows) {
      const parsed = parseJsonData<StoredDeskData>(row.data);
      if (parsed) {
        deskMap.set(row.owner_key.trim().toLowerCase(), {
          desk: parsed,
          updatedAt: row.updated_at,
        });
      }
    }

    const users = await Promise.all(
      accounts.map(async (acc) => {
        const key = acc.email.trim().toLowerCase();
        const entry = deskMap.get(key);
        const desk =
          entry?.desk ??
          buildFreshDeskData(`${acc.first_name} ${acc.last_name}`.trim(), key, acc.created_at);
        const userId = await stableUserId(key);
        const telegramPublicId = key.startsWith("tg_") && key.endsWith("@telegram.local") ? key.slice(3, -"@telegram.local".length) : undefined;
        const levelIdx = desk.cycle ? desk.cycle.level : 0;
        const configuredLevels = Array.isArray(adminConfig.levels)
          ? (adminConfig.levels as Array<{ id?: number; tier?: string }>)
          : [];
        const configuredLevel = configuredLevels.find((level) => level.id === levelIdx);
        const vip = desk.vipOverride || configuredLevel?.tier || configuredLevel?.name || "Unassigned";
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
          publicId: telegramPublicId,
          authProvider: telegramPublicId ? "telegram" : "email",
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
          debugEarningEnabled: Boolean(desk.debugEarningEnabled),
          debugEarningIntervalSeconds: Math.max(1, Math.floor(desk.debugEarningIntervalSeconds ?? 86400)),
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
      withdrawalAddress?: string;
      withdrawalNetwork?: string;
      customTasks?: StoredDeskData["assignedWithdrawalTasks"];
      receiptDataUrl?: string;
      receiptName?: string;
      approvedAt?: string;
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
            item.status === "rejected"
              ? "Rejected"
              : item.status === "pending"
                ? "Pending"
                : "Verified";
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
            withdrawalAddress: item.withdrawalAddress,
            withdrawalNetwork: item.withdrawalNetwork,
            customTasks: (desk.assignedWithdrawalTasks ?? []).filter(
              (task) => !task.withdrawalId || task.withdrawalId === item.id,
            ) as StoredDeskData["assignedWithdrawalTasks"],
            receiptDataUrl: desk.withdrawalReceipts?.[item.id]?.dataUrl,
            receiptName: desk.withdrawalReceipts?.[item.id]?.name,
            approvedAt: desk.withdrawalReceipts?.[item.id] ? item.createdAt : undefined,
          });
          ledgerAudit.push({
            id: item.id,
            userId,
            type: "Withdrawal",
            amountCents: Math.abs(item.amountCents),
            status:
              wStatus === "Completed"
                ? "Completed"
                : wStatus === "Rejected"
                  ? "Rejected"
                  : "Pending",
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
    withdrawals.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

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

function applyAdminDeskMutation(
  desk: StoredDeskData,
  data: {
    action: "adjustBalance" | "setStatus" | "setVip" | "setDepositStatus" | "setWithdrawalStatus" | "setEarningDebug" | "setCustomWithdrawalTasks" | "setWithdrawalReceipt";
    field?: "withdrawableCents" | "tradingCents";
    deltaCents?: number;
    status?: string;
    vip?: string;
    ledgerId?: string;
    debugEnabled?: boolean;
    debugIntervalSeconds?: number;
    tasks?: unknown[];
      receiptDataUrl?: string;
      receiptName?: string;
  },
  now: string,
) {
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
  } else if (data.action === "setEarningDebug") {
    desk.debugEarningEnabled = Boolean(data.debugEnabled);
    desk.debugEarningIntervalSeconds = Math.max(1, Math.floor(Number(data.debugIntervalSeconds) || 1));
  } else if (data.action === "setDepositStatus" && data.ledgerId && data.status) {
    const targetStatus: LedgerEntry["status"] =
      data.status === "Rejected"
        ? "rejected"
        : data.status === "Pending"
          ? "pending"
          : "completed";
    desk.ledger = (desk.ledger ?? []).map((entry) => {
      if (entry.id !== data.ledgerId) return entry;
      const wasCompleted = entry.status === "completed";
      const willComplete = targetStatus === "completed";
      if (!wasCompleted && willComplete) {
        desk.tradingCents = (desk.tradingCents ?? 0) + Math.abs(entry.amountCents);
      } else if (wasCompleted && !willComplete) {
        desk.tradingCents = Math.max(0, (desk.tradingCents ?? 0) - Math.abs(entry.amountCents));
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
        desk.withdrawableCents = (desk.withdrawableCents ?? 0) + Math.abs(entry.amountCents);
      } else if (wasRejected && !willReject) {
        desk.withdrawableCents = Math.max(
          0,
          (desk.withdrawableCents ?? 0) - Math.abs(entry.amountCents),
        );
      }
      return { ...entry, status: targetStatus };
    });
  } else if (
    data.action === "setCustomWithdrawalTasks" ||
    data.action === "addCustomWithdrawalTask" ||
    data.action === "updateCustomWithdrawalTask" ||
    data.action === "removeCustomWithdrawalTask"
  ) {
    const existing = Array.isArray(desk.assignedWithdrawalTasks) ? desk.assignedWithdrawalTasks : [];
    const wid =
      data.withdrawalId ||
      ((Array.isArray(data.tasks) ? data.tasks[0] : data.task) as { withdrawalId?: string } | undefined)?.withdrawalId;
    if (!wid) throw new Error("Withdrawal id is required for task changes.");

    const forThis = existing.filter((t) => t.withdrawalId === wid);
    const other = existing.filter((t) => t.withdrawalId !== wid);

    if (data.action === "addCustomWithdrawalTask") {
      if (forThis.length >= 3) throw new Error("A withdrawal can have a maximum of 3 tasks.");
      const task = data.task && typeof data.task === "object" ? { ...(data.task as Record<string, unknown>) } : null;
      if (!task || typeof task.id !== "string") throw new Error("Task data is required.");
      task.withdrawalId = wid;
      task.status = "pending";
      desk.assignedWithdrawalTasks = [...other, ...forThis, task as any];
    } else if (data.action === "updateCustomWithdrawalTask") {
      if (!data.taskId) throw new Error("Task id is required.");
      const target = forThis.find((t) => t.id === data.taskId);
      if (!target) throw new Error("Task not found.");
      if (target.status === "paid") throw new Error("Completed tasks cannot be edited.");
      const patch = data.task && typeof data.task === "object" ? data.task as Record<string, unknown> : {};
      const updated = { ...target, ...patch, id: target.id, withdrawalId: wid, status: "pending" as const };
      desk.assignedWithdrawalTasks = [...other, ...forThis.map((t) => t.id === data.taskId ? updated as any : t)];
    } else if (data.action === "removeCustomWithdrawalTask") {
      if (!data.taskId) throw new Error("Task id is required.");
      const target = forThis.find((t) => t.id === data.taskId);
      if (!target) throw new Error("Task not found.");
      if (target.status === "paid") throw new Error("Completed tasks cannot be removed.");
      desk.assignedWithdrawalTasks = [...other, ...forThis.filter((t) => t.id !== data.taskId)];
    } else {
      const incoming = Array.isArray(data.tasks) ? data.tasks : [];
      const normalized = incoming
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object"))
        .map((t) => ({ ...t, withdrawalId: wid }));
      if (normalized.length > 3) throw new Error("A withdrawal can have a maximum of 3 tasks.");
      const paid = forThis.filter((t) => t.status === "paid");
      const incomingIds = new Set(normalized.map((t) => String(t.id || "")));
      const paidKept = paid.filter((t) => !incomingIds.has(t.id));
      if (paidKept.length + normalized.length > 3) {
        throw new Error("A withdrawal can have a maximum of 3 tasks.");
      }
      const paidIds = new Set(paid.map((t) => t.id));
      const merged = normalized.map((t) => paidIds.has(String(t.id)) ? { ...t, status: "paid" } : t);
      desk.assignedWithdrawalTasks = [...other, ...paidKept, ...merged] as any;
    }
  } else if (data.action === "setWithdrawalReceipt" && data.ledgerId && data.receiptDataUrl) {
    desk.withdrawalReceipts = {
      ...(desk.withdrawalReceipts || {}),
      [data.ledgerId]: { dataUrl: data.receiptDataUrl, name: data.receiptName || "receipt" },
    };
  }
}

export const completeWithdrawalTaskFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; taskId: string; withdrawalId: string; payCents: number; rewardCents: number }) => input)
  .handler(async ({ data }): Promise<{ ok: true; newWithdrawalCents: number } | { ok: false; error: string }> => {
    const ownerKey = await resolveTelegramOwnerKey(data.ownerKey);
    if (!ownerKey) return { ok: false, error: "Account required." };
    // payCents/rewardCents are intentionally ignored. Money is calculated from the server-stored task and desk state.
    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    if (!supabase) return { ok: false, error: "Server unavailable." };
    const { data: row, error } = await supabase.from("tradebot_desk_states").select("data").eq("owner_key", ownerKey).maybeSingle<{ data: unknown }>();
    if (error || !row) return { ok: false, error: "Account not found." };
    const desk = parseJsonData<StoredDeskData>(row.data);
    if (!desk) return { ok: false, error: "Account state missing." };
    const tasks = Array.isArray(desk.assignedWithdrawalTasks) ? desk.assignedWithdrawalTasks : [];
    const task = tasks.find((t) => t.id === data.taskId);
    if (!task) return { ok: false, error: "Task not found." };
    if (task.status === "paid") return { ok: false, error: "Task already completed." };
    if (task.withdrawalId !== data.withdrawalId) return { ok: false, error: "Task does not belong to this withdrawal." };

    const pendingWithdrawal = (desk.ledger ?? []).find(
      (entry) => entry.id === data.withdrawalId && entry.kind === "withdrawal" && entry.status === "pending",
    );
    if (!pendingWithdrawal) return { ok: false, error: "Withdrawal is no longer pending." };

    const totalDeposit = (desk.ledger ?? [])
      .filter((e) => e.kind === "deposit" && e.status === "completed" && e.amountCents > 0)
      .reduce((sum, e) => sum + e.amountCents, 0);
    const trading = Number(desk.tradingCents ?? 0);
    const withdrawable = Number(desk.withdrawableCents ?? 0);
    const withdrawalAmount = Math.abs(pendingWithdrawal.amountCents);
    const basis = task.percentBasis === "withdrawal_amount" ? withdrawalAmount
      : task.percentBasis === "current_balance" ? withdrawable
      : task.percentBasis === "total_trading" ? trading
      : totalDeposit;
    const payCents = task.amountType === "fixed"
      ? Math.max(0, Math.round(task.fixedCents || 0))
      : Math.max(0, Math.round((basis * Number(task.percent || 0)) / 100));
    const rewardBasis = task.rewardBasis === "total_deposit" ? totalDeposit
      : task.rewardBasis === "current_balance" ? withdrawable
      : task.rewardBasis === "total_trading" ? trading
      : withdrawalAmount;
    const rewardCents = task.rewardType === "fixed"
      ? Math.max(0, Math.round(task.rewardFixedCents || 0))
      : Math.max(0, Math.round(rewardBasis * Number(task.rewardMultiplier || 1)));
    // Record payment as a deposit for total-deposited tracking only. Do not touch trading or withdrawable.
    const payEntry: LedgerEntry = {
      id: `pay_${Date.now().toString(36)}`,
      kind: "deposit",
      amountCents: payCents,
      status: "completed",
      source: `Task payment (fee) · ${task.name}`,
      createdAt: new Date().toISOString(),
    };
    desk.ledger = [payEntry, ...(desk.ledger ?? [])];
    // Add reward to the pending withdrawal amount (server-side).
    const wd = (desk.ledger ?? []).find((e) => e.id === data.withdrawalId && e.kind === "withdrawal");
    if (wd) {
      wd.amountCents = -(Math.abs(wd.amountCents) + rewardCents);
    }
    desk.assignedWithdrawalTasks = tasks.map((t) => t.id === data.taskId ? { ...t, status: "paid" as const } : t);
    await supabase.from("tradebot_desk_states").upsert({ owner_key: ownerKey, data: desk, updated_at: new Date().toISOString() }, { onConflict: "owner_key" });
    return { ok: true, newWithdrawalCents: wd ? Math.abs(wd.amountCents) : 0 };
  });

export const adminUpdateUserDeskFn = createServerFn({ method: "POST" })
  .validator(
    (input: {
      email: string;
      action: "adjustBalance" | "setStatus" | "setVip" | "setDepositStatus" | "setWithdrawalStatus" | "setEarningDebug" | "setCustomWithdrawalTasks" | "addCustomWithdrawalTask" | "updateCustomWithdrawalTask" | "removeCustomWithdrawalTask" | "setWithdrawalReceipt";
      field?: "withdrawableCents" | "tradingCents";
      deltaCents?: number;
      status?: string;
      vip?: string;
      ledgerId?: string;
      debugEnabled?: boolean;
      debugIntervalSeconds?: number;
      tasks?: unknown[];
      task?: unknown;
      taskId?: string;
      withdrawalId?: string;
      receiptDataUrl?: string;
      receiptName?: string;
    }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const email = data.email.trim().toLowerCase();
    if (!email) return { ok: false, error: "Missing user email." };

    const { getSupabaseAdmin } = await import("@/lib/supabase.server");
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    if (supabase) {
      const { data: row, error } = await supabase
        .from("tradebot_desk_states")
        .select("data")
        .eq("owner_key", email)
        .maybeSingle<{ data: unknown }>();
      if (!error) {
        const desk = parseJsonData<StoredDeskData>(row?.data) ?? buildFreshDeskData(email, email, now);
        try {
          applyAdminDeskMutation(desk, data, now);
        } catch (error) {
          return { ok: false, error: error instanceof Error ? error.message : "Server validation failed." };
        }
        const { error: saveError } = await supabase.from("tradebot_desk_states").upsert(
          { owner_key: email, data: desk, updated_at: now },
          { onConflict: "owner_key" },
        );
        if (saveError) return { ok: false, error: "Could not persist the server state." };
        await syncLedgerTransactionsSupabase(supabase, email, desk.ledger);
        return { ok: true };
      }
    }

    const pgSql = await getPostgresSql();
    if (pgSql) {
      const rows = await pgSql<{ data: unknown }>`
        SELECT data FROM tradebot_desk_states WHERE owner_key = ${email} LIMIT 1
      `;
      const desk =
        parseJsonData<StoredDeskData>(rows[0]?.data) ?? buildFreshDeskData(email, email, now);
      try {
        applyAdminDeskMutation(desk, data, now);
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Server validation failed." };
      }
      const json = JSON.stringify(desk);
      await pgSql`
        INSERT INTO tradebot_desk_states (owner_key, data, updated_at)
        VALUES (${email}, ${json}::jsonb, now())
        ON CONFLICT (owner_key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
      `;
      await syncLedgerTransactionsPg(pgSql, email, desk.ledger);
      return { ok: true };
    }

    return withLocalStore((store) => {
      const existing = store.deskStates[email]?.data;
      const desk = existing ? { ...existing } : buildFreshDeskData(email, email, now);
      applyAdminDeskMutation(desk, data, now);
      store.deskStates[email] = {
        owner_key: email,
        data: desk,
        updated_at: now,
      };
      syncLedgerTransactionsLocal(store, email, desk.ledger);
      return { dirty: true, result: { ok: true } };
    });
  });

export const submitSupportTicketFn = createServerFn({ method: "POST" })
  .validator((input: { email: string; subject: string; message: string }) => input)
  .handler(
    async ({ data }): Promise<{ ok: true; ticketId: string } | { ok: false; error: string }> => {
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
          return { ok: false, error: "Could not save support request." };
        }
      }

      const pgSql = await getPostgresSql();
      if (pgSql) {
        await pgSql`
          INSERT INTO tradebot_support_tickets (id, email, subject, message, status, created_at)
          VALUES (${ticketId}, ${email}, ${subject}, ${message}, 'open', ${now})
        `;
        return { ok: true, ticketId };
      }

      return withLocalStore((store) => {
        store.supportTickets.push({
          id: ticketId,
          email,
          subject,
          message,
          status: "open",
          created_at: now,
        });
        return { dirty: true, result: { ok: true as const, ticketId } };
      });
    },
  );

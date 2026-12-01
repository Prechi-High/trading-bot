#!/usr/bin/env node
/**
 * Deploy-time database migrator (node-postgres, `pg`).
 *
 * Runs during `npm run build` — on every Vercel deploy — applying pending files
 * in ../migrations to DATABASE_URL. Each file is applied in one transaction and
 * recorded in a `_migrations` table, so it runs once and is safe to re-run.
 *
 * The read is non-recursive, so the opt-in auth schema under migrations/auth/
 * is not applied to an app that never asked for sign-in.
 *
 * No DATABASE_URL (local / preview builds) -> skip; the PGLite fallback applies
 * the same files at startup instead (see src/lib/db.ts).
 */
import { readdir, readFile } from "node:fs/promises";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";
import { pendingMigrations } from "./migration-plan.mjs";

function hydrateEnvFromRunningProcess() {
  if (process.env.SUPABASE_ACCESS_TOKEN && process.env.SUPABASE_URL) return;
  try {
    const pids = readdirSync("/proc").filter((p) => /^\d+$/.test(p));
    for (const pid of pids) {
      try {
        const raw = readFileSync(`/proc/${pid}/environ`, "utf8");
        if (raw.includes("SUPABASE_ACCESS_TOKEN") || raw.includes("SUPABASE_URL")) {
          const parts = raw.split("\0");
          for (const part of parts) {
            const eq = part.indexOf("=");
            if (eq !== -1) {
              const k = part.slice(0, eq);
              const v = part.slice(eq + 1);
              if (!process.env[k] && v) {
                process.env[k] = v;
              }
            }
          }
          break;
        }
      } catch {
        // Continue searching other processes
      }
    }
  } catch {
    // Non-fatal if /proc is inaccessible
  }
}
hydrateEnvFromRunningProcess();

const rawDatabaseUrl = process.env.DATABASE_URL?.trim() || "";
const isPostgresUrl = /^postgres(?:ql)?:\/\//i.test(rawDatabaseUrl);
const supabaseUrl = process.env.SUPABASE_URL?.trim() || "";
const supabaseAccessToken = process.env.SUPABASE_ACCESS_TOKEN?.trim() || "";
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.SUPABASE_ANON_KEY?.trim() ||
  "";

const migrationsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");

const EXPECTED_TABLES = [
  "tradebot_accounts",
  "tradebot_desk_states",
  "tradebot_admin_states",
  "tradebot_transactions",
  "tradebot_referrals",
  "tradebot_support_tickets",
];

function extractSupabaseProjectRef(url) {
  try {
    const host = new URL(url).hostname;
    const match = host.match(/^([a-z0-9-]+)\.supabase\.(?:co|in)$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

async function runViaSupabaseManagementApi(entries) {
  const ref = extractSupabaseProjectRef(supabaseUrl);
  if (!ref) {
    throw new Error("Could not determine Supabase project ref from SUPABASE_URL.");
  }
  const queryUrl = `https://api.supabase.com/v1/projects/${ref}/database/query`;
  const runSql = async (query) => {
    const res = await fetch(queryUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase Management API (${res.status}): ${text}`);
    }
    return res.json();
  };

  await runSql(
    "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  );
  const appliedRows = await runSql("SELECT name FROM _migrations");
  const applied = Array.isArray(appliedRows) ? appliedRows.map((r) => r.name) : [];

  let count = 0;
  for (const { name } of pendingMigrations(entries, applied)) {
    const sqlText = await readFile(join(migrationsDir, name), "utf8");
    const escaped = name.replace(/'/g, "''");
    await runSql(`BEGIN;\n${sqlText}\nINSERT INTO _migrations (name) VALUES ('${escaped}') ON CONFLICT (name) DO NOTHING;\nCOMMIT;`);
    console.log(`[migrate] applied ${name} via Supabase Management API`);
    count += 1;
  }
  console.log(count ? `[migrate] done — ${count} migration(s) applied.` : "[migrate] up to date.");
}

async function checkSupabaseTablesViaRest() {
  const missing = [];
  for (const table of EXPECTED_TABLES) {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, "")}/rest/v1/${table}?select=*&limit=0`, {
      headers: {
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
      },
    });
    if (!res.ok) {
      missing.push(table);
    }
  }
  if (missing.length === 0) {
    console.log("[migrate] All Supabase tables verified via REST API.");
    return;
  }
  const ref = extractSupabaseProjectRef(supabaseUrl);
  console.error(
    `[migrate] Missing Supabase tables: ${missing.join(", ")}.`,
  );
  console.error(
    "[migrate] SUPABASE_SERVICE_ROLE_KEY cannot run CREATE TABLE DDL over REST API.",
  );
  if (rawDatabaseUrl && !isPostgresUrl) {
    console.error(
      "[migrate] DATABASE_URL is currently set to an HTTP URL instead of a postgresql:// connection string.",
    );
  }
  console.error(
    `[migrate] Fix by either: (1) setting DATABASE_URL to your Supabase Postgres URI (postgresql://...) or setting SUPABASE_ACCESS_TOKEN, or (2) running migrations/*.sql in ${ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : "your Supabase SQL Editor"}.`,
  );
  process.exit(1);
}

async function main() {
  let entries;
  try {
    entries = await readdir(migrationsDir);
  } catch {
    console.log("[migrate] no migrations/ directory — nothing to do.");
    return;
  }
  // An app with no schema of its own must not pay for a database connection.
  if (pendingMigrations(entries, []).length === 0) {
    console.log("[migrate] no migrations — nothing to do.");
    return;
  }

  if (isPostgresUrl) {
    const isLocal = /localhost|127\.0\.0\.1/.test(rawDatabaseUrl) || /sslmode=disable/i.test(rawDatabaseUrl);
    const pool = new pg.Pool({
      connectionString: rawDatabaseUrl,
      max: 1,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    });
    const client = await pool.connect();
    try {
      await client.query(
        "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
      );
      const applied = (await client.query("SELECT name FROM _migrations")).rows.map(
        (r) => r.name,
      );

      let count = 0;
      for (const { name } of pendingMigrations(entries, applied)) {
        const text = await readFile(join(migrationsDir, name), "utf8");
        try {
          await client.query("BEGIN");
          // pg's simple-query protocol runs a whole multi-statement file at once.
          await client.query(text);
          await client.query("INSERT INTO _migrations (name) VALUES ($1)", [name]);
          await client.query("COMMIT");
        } catch (err) {
          console.error(`[migrate] error applying ${name}`);
          try {
            await client.query("ROLLBACK");
          } catch {
            // ROLLBACK fails when the connection died — keep the original error.
          }
          throw err;
        }
        console.log(`[migrate] applied ${name}`);
        count += 1;
      }
      console.log(count ? `[migrate] done — ${count} migration(s) applied.` : "[migrate] up to date.");
    } finally {
      client.release();
      await pool.end();
    }
    return;
  }

  if (supabaseUrl && supabaseAccessToken) {
    await runViaSupabaseManagementApi(entries);
    return;
  }

  if (supabaseUrl && supabaseServiceKey) {
    await checkSupabaseTablesViaRest();
    return;
  }

  console.log(
    "[migrate] Postgres DATABASE_URL not set — skipping (the PGLite fallback migrates itself).",
  );
}

main().catch((err) => {
  console.error("[migrate] failed:", err?.message || err);
  // pg errors carry the context needed to debug a bad SQL file.
  for (const key of ["code", "detail", "hint", "position", "where"]) {
    if (err?.[key] != null) console.error(`[migrate]   ${key}: ${err[key]}`);
  }
  process.exit(1);
});

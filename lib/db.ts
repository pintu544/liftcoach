import { neon } from "@neondatabase/serverless";
import { createCipheriv, createDecipheriv, randomBytes, createHash } from "crypto";

// Server-only DB + token encryption. Schema applied idempotently.

function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL not set");
  return neon(process.env.DATABASE_URL);
}

let schemaReady: Promise<void> | null = null;
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    const q = sql();
    schemaReady = (async () => {
      await q`CREATE TABLE IF NOT EXISTS liftcoach_users (
        id SERIAL PRIMARY KEY,
        hevy_user_id TEXT UNIQUE NOT NULL,
        username TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS liftcoach_hevy_tokens (
        user_id INT PRIMARY KEY REFERENCES liftcoach_users(id),
        access_token_enc TEXT NOT NULL,
        refresh_token_enc TEXT,
        expires_at TIMESTAMPTZ
      )`;
      await q`CREATE TABLE IF NOT EXISTS liftcoach_plans (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES liftcoach_users(id),
        week_start DATE,
        routine_ids TEXT,
        diff_json JSONB,
        reasoning TEXT,
        status TEXT DEFAULT 'proposed',
        created_at TIMESTAMPTZ DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS liftcoach_routine_versions (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES liftcoach_users(id),
        routine_id TEXT,
        snapshot_json JSONB,
        created_at TIMESTAMPTZ DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS liftcoach_share_reports (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES liftcoach_users(id),
        token TEXT UNIQUE,
        plan_id INT REFERENCES liftcoach_plans(id),
        created_at TIMESTAMPTZ DEFAULT now()
      )`;
    })();
  }
  return schemaReady;
}

function key(): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET not set");
  return createHash("sha256").update(secret).digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}

export function decrypt(payload: string): string {
  const [iv, tag, enc] = payload.split(".").map((s) => Buffer.from(s, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

export async function upsertUserWithTokens(
  hevyUserId: string,
  username: string,
  accessToken: string,
  refreshToken: string | null,
  expiresInSec: number | null,
): Promise<number> {
  await ensureSchema();
  const q = sql();
  const rows = await q`
    INSERT INTO liftcoach_users (hevy_user_id, username) VALUES (${hevyUserId}, ${username})
    ON CONFLICT (hevy_user_id) DO UPDATE SET username = EXCLUDED.username
    RETURNING id`;
  const userId = rows[0].id as number;
  const expiresAt = expiresInSec
    ? new Date(Date.now() + expiresInSec * 1000).toISOString()
    : null;
  await q`
    INSERT INTO liftcoach_hevy_tokens (user_id, access_token_enc, refresh_token_enc, expires_at)
    VALUES (${userId}, ${encrypt(accessToken)},
            ${refreshToken ? encrypt(refreshToken) : null}, ${expiresAt})
    ON CONFLICT (user_id) DO UPDATE SET
      access_token_enc = EXCLUDED.access_token_enc,
      refresh_token_enc = EXCLUDED.refresh_token_enc,
      expires_at = EXCLUDED.expires_at`;
  return userId;
}

/** True when the access token is expired or within 60 s of expiry. */
export function needsRefresh(expiresAt: string | Date | null, now = Date.now()): boolean {
  if (!expiresAt) return false; // unknown expiry: use token, Hevy 401s if dead
  return new Date(expiresAt).getTime() - now < 60_000;
}

export async function getAccessToken(userId: number): Promise<string | null> {
  await ensureSchema();
  const q = sql();
  const rows = await q`SELECT access_token_enc, refresh_token_enc, expires_at
    FROM liftcoach_hevy_tokens WHERE user_id = ${userId}`;
  if (!rows.length) return null;
  if (!needsRefresh(rows[0].expires_at as string | null)) {
    return decrypt(rows[0].access_token_enc as string);
  }
  // Access tokens last ~1 h; refresh tokens are single-use with rotation,
  // so persist the rotated pair immediately. Failure => reconnect prompt.
  if (!rows[0].refresh_token_enc) return null;
  try {
    const res = await fetch("https://hevy.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: decrypt(rows[0].refresh_token_enc as string),
        client_id: process.env.HEVY_CLIENT_ID ?? "",
        client_secret: process.env.HEVY_CLIENT_SECRET ?? "",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const tokens = await res.json();
    if (!tokens.access_token) return null;
    const expiresAt = tokens.expires_in
      ? new Date(Date.now() + tokens.expires_in * 1000).toISOString() : null;
    await q`UPDATE liftcoach_hevy_tokens SET
      access_token_enc = ${encrypt(tokens.access_token)},
      refresh_token_enc = ${tokens.refresh_token ? encrypt(tokens.refresh_token) : rows[0].refresh_token_enc},
      expires_at = ${expiresAt}
      WHERE user_id = ${userId}`;
    return tokens.access_token as string;
  } catch {
    return null;
  }
}

// --- Task 7/8: snapshots, undo, share reports ---------------------------

export interface Snapshot {
  id: number;
  routineId: string;
  before: unknown;
  afterFingerprint: string;
  createdAt: string;
}

export async function saveSnapshot(
  userId: number,
  routineId: string,
  before: unknown,
  afterFingerprint: string,
): Promise<number> {
  await ensureSchema();
  const q = sql();
  const rows = await q`
    INSERT INTO liftcoach_routine_versions (user_id, routine_id, snapshot_json)
    VALUES (${userId}, ${routineId}, ${JSON.stringify({ before, afterFingerprint })}::jsonb)
    RETURNING id`;
  return rows[0].id as number;
}

export async function latestSnapshot(
  userId: number,
  routineId: string,
): Promise<Snapshot | null> {
  await ensureSchema();
  const q = sql();
  const rows = await q`
    SELECT id, routine_id, snapshot_json, created_at
    FROM liftcoach_routine_versions
    WHERE user_id = ${userId} AND routine_id = ${routineId}
    ORDER BY id DESC LIMIT 1`;
  if (!rows.length) return null;
  const snap = rows[0].snapshot_json as { before: unknown; afterFingerprint: string };
  return {
    id: rows[0].id as number,
    routineId: rows[0].routine_id as string,
    before: snap.before,
    afterFingerprint: snap.afterFingerprint,
    createdAt: String(rows[0].created_at),
  };
}

export interface ShareReport {
  username: string;
  weekLabel: string;
  changes: {
    title: string;
    routineTitle: string;
    state: string;
    currentLoadKg: number;
    targetLoadKg: number;
    targetReps: number;
    evidence: string;
    rule: string;
  }[];
}

export async function createShareReport(
  userId: number | null,
  report: ShareReport,
): Promise<string> {
  await ensureSchema();
  const q = sql();
  const planRows = await q`
    INSERT INTO liftcoach_plans (user_id, week_start, diff_json, status)
    VALUES (${userId}, CURRENT_DATE, ${JSON.stringify(report)}::jsonb, 'shared')
    RETURNING id`;
  const token = randomBytes(12).toString("base64url");
  await q`
    INSERT INTO liftcoach_share_reports (user_id, token, plan_id)
    VALUES (${userId}, ${token}, ${planRows[0].id})`;
  return token;
}

export async function getShareReport(token: string): Promise<ShareReport | null> {
  await ensureSchema();
  const q = sql();
  const rows = await q`
    SELECT p.diff_json AS report
    FROM liftcoach_share_reports s
    JOIN liftcoach_plans p ON p.id = s.plan_id
    WHERE s.token = ${token}
    LIMIT 1`;
  return rows.length ? (rows[0].report as ShareReport) : null;
}

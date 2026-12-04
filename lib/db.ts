// Server-only access to Supabase RPC functions. Every call fails soft: the site
// keeps working (without live numbers) if the database is missing or slow.
import "server-only";

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

export function dbEnabled(): boolean {
  return Boolean(URL_ && KEY);
}

export class DbError extends Error {}

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}, timeoutMs = 4000): Promise<T> {
  if (!URL_ || !KEY) throw new DbError("db_disabled");
  const res = await fetch(`${URL_.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    let msg = `db_${res.status}`;
    try {
      const j = await res.json();
      if (j?.message) msg = String(j.message);
    } catch {
      /* ignore */
    }
    throw new DbError(msg);
  }
  return (await res.json()) as T;
}

// Simple per-instance rate limit for write endpoints.
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

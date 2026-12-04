import { NextResponse } from "next/server";
import { clientIp, dbEnabled, rateLimited, rpc } from "@/lib/db";
import { sha256 } from "@/lib/recapServer";

/** Count this visitor once per day (deduped in the database by hashed IP). */
export async function POST(req: Request) {
  if (!dbEnabled()) return NextResponse.json({ ok: false });
  const ip = clientIp(req);
  if (rateLimited(`visit:${ip}`, 5, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  try {
    await rpc("rt_visit", { p_ip_hash: sha256(`${ip}|${process.env.IP_SALT ?? process.env.SUPABASE_URL ?? ""}`) }, 2500);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}

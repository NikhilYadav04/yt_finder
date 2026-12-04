import { NextResponse } from "next/server";
import { clientIp, dbEnabled, rateLimited, rpc } from "@/lib/db";
import { cleanHandle, cleanText, isPlatform, isUuid, NICK_MAX } from "@/lib/recap";
import { sha256 } from "@/lib/recapServer";

async function readToken(req: Request): Promise<{ token: string; body: Record<string, unknown> }> {
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    /* empty */
  }
  const token = String(body.token ?? "");
  return { token: /^[a-f0-9]{32,64}$/.test(token) ? token : "", body };
}

/** Add or change my nickname + handle after the reveal. Owner token required. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/recaps/[id]">) {
  const { id } = await ctx.params;
  if (!dbEnabled() || !isUuid(id)) return NextResponse.json({ ok: false }, { status: 400 });
  if (rateLimited(`contact:${clientIp(req)}`, 10, 60_000)) return NextResponse.json({ ok: false, error: "Too many tries. Wait a minute." }, { status: 429 });
  const { token, body } = await readToken(req);
  const platform = isPlatform(body.platform) ? body.platform : null;
  const handle = typeof body.handle === "string" ? cleanHandle(body.handle) : "";
  if (!token || !platform || !handle) return NextResponse.json({ ok: false, error: "Enter your handle." }, { status: 400 });
  const nickname = typeof body.nickname === "string" ? cleanText(body.nickname, NICK_MAX) || null : null;
  try {
    const ok = await rpc<boolean>("rt_set_contact", { p_id: id, p_token_hash: sha256(token), p_handle: handle, p_platform: platform, p_nickname: nickname });
    return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
  } catch {
    return NextResponse.json({ ok: false, error: "Couldn't save. Try again." }, { status: 502 });
  }
}

/** Delete my entry. Needs the token that only the creator's browser holds. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/recaps/[id]">) {
  const { id } = await ctx.params;
  if (!dbEnabled() || !isUuid(id)) return NextResponse.json({ ok: false }, { status: 400 });
  const { token } = await readToken(req);
  if (!token) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const ok = await rpc<boolean>("rt_delete", { p_id: id, p_token_hash: sha256(token) });
    return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}

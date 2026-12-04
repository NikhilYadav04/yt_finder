import { after, NextResponse } from "next/server";
import { clientIp, dbEnabled, DbError, rateLimited, rpc } from "@/lib/db";
import { sha256 } from "@/lib/recapServer";
import { resolveChannels } from "@/lib/youtube";
import { cleanHandle, cleanText, isBadge, isPlatform, itemKey, ITEM_MAX, MAX_ITEMS, MIN_ITEMS, NICK_MAX, TITLE_MAX } from "@/lib/recap";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Approximate location from Vercel's IP geo headers. Opting out drops city and coordinates. */
function geo(req: Request, share: boolean) {
  if (!share) return { p_city: null, p_lat: null, p_lon: null };
  let city: string | null = req.headers.get("x-vercel-ip-city");
  try {
    city = city ? cleanText(decodeURIComponent(city), 60) || null : null;
  } catch {
    city = null;
  }
  const lat = Number(req.headers.get("x-vercel-ip-latitude"));
  const lon = Number(req.headers.get("x-vercel-ip-longitude"));
  const ok = req.headers.has("x-vercel-ip-latitude") && Number.isFinite(lat) && Number.isFinite(lon);
  return { p_city: city, p_lat: ok ? lat : null, p_lon: ok ? lon : null };
}

export async function POST(req: Request) {
  if (!dbEnabled()) return bad("Matching is offline right now. Try again in a bit.", 503);
  const ip = clientIp(req);
  if (rateLimited(`recap:${ip}`, 8, 60_000)) return bad("Too many tries. Wait a minute.", 429);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Bad request");
  }

  const raw = Array.isArray(body.items) ? body.items : [];
  const seen = new Set<string>();
  const items: { key: string; name: string; badge: string }[] = [];
  for (const it of raw.slice(0, 40)) {
    if (!it || typeof it !== "object") continue;
    const name = cleanText(String((it as { name?: unknown }).name ?? ""), ITEM_MAX);
    const badge = (it as { badge?: unknown }).badge;
    const key = itemKey(name);
    if (!name || key.length < 2 || seen.has(key)) continue;
    seen.add(key);
    items.push({ key, name, badge: isBadge(badge) ? badge : "" });
    if (items.length >= MAX_ITEMS) break;
  }
  if (items.length < MIN_ITEMS) return bad(`Add at least ${MIN_ITEMS} things from your Recap.`);

  const token = typeof body.token === "string" && /^[a-f0-9]{32,64}$/.test(body.token) ? body.token : null;
  if (!token) return bad("Bad request");
  const platform = isPlatform(body.platform) ? body.platform : null;
  const handle = platform && typeof body.handle === "string" ? cleanHandle(body.handle) : "";

  try {
    const res = await rpc<{ id: string; serial: number }>("rt_submit", {
      p_keys: items.map((i) => i.key),
      p_names: items.map((i) => i.name),
      p_badges: items.map((i) => i.badge),
      p_token_hash: sha256(token),
      p_title: typeof body.title === "string" ? cleanText(body.title, TITLE_MAX) || null : null,
      p_country: req.headers.get("x-vercel-ip-country"),
      p_nickname: typeof body.nickname === "string" ? cleanText(body.nickname, NICK_MAX) || null : null,
      p_handle: handle || null,
      p_platform: handle ? platform : null,
      p_ip_hash: sha256(`${ip}|${process.env.IP_SALT ?? process.env.SUPABASE_URL ?? ""}`),
      ...geo(req, body.showCity !== false),
    });
    // Look up channel avatars for Top Fan creators after responding.
    const badged = items.filter((i) => i.badge);
    if (badged.length) after(() => resolveChannels(badged));
    return NextResponse.json(res);
  } catch (e) {
    if (e instanceof DbError && e.message.includes("rate_limited")) return bad("Too many entries from your network. Try later.", 429);
    return bad("Couldn't save right now. Try again.", 502);
  }
}

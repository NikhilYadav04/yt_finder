import "server-only";
import { createHash } from "node:crypto";
import { dbEnabled, rpc } from "./db";
import { cachedChannels, type Channel } from "./youtube";
import { compare, isUuid, pickTwin, type Club, type Recap, type SiteStats, type Twin } from "./recap";

export interface ChannelInfo {
  avatar: string | null;
  subs: number | null;
}

export interface RecapResult {
  recap: Recap;
  twin: Twin | null;
  clubs: Club[];
  channels: Record<string, ChannelInfo>;
  vs: { other: Recap; score: number; shared: string[]; distanceKm: number | null } | null;
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function getRecap(id: string): Promise<Recap | null> {
  if (!dbEnabled() || !isUuid(id)) return null;
  try {
    return await rpc<Recap | null>("rt_get", { p_id: id }, 3000);
  } catch {
    return null;
  }
}

function toInfo(m: Map<string, Channel>): Record<string, ChannelInfo> {
  const out: Record<string, ChannelInfo> = {};
  for (const [k, c] of m) if (c.avatar_url || c.subs) out[k] = { avatar: c.avatar_url, subs: c.subs };
  return out;
}

export async function loadResult(id: string, vsId?: string | null): Promise<RecapResult | null> {
  const recap = await getRecap(id);
  if (!recap) return null;
  const badgeKeys = recap.keys.filter((_, i) => recap.badges[i]);
  const [candidates, clubs, channels, other] = await Promise.all([
    rpc<Recap[]>("rt_candidates", { p_id: id, p_limit: 150 }, 4000).catch(() => [] as Recap[]),
    rpc<Club[]>("rt_clubs", { p_id: id }, 4000).catch(() => [] as Club[]),
    cachedChannels(badgeKeys),
    vsId && vsId !== id ? getRecap(vsId) : Promise.resolve(null),
  ]);
  // Mutual reveal: the twin's handle is only sent if this Recap shared one too.
  let twin = pickTwin(recap, candidates);
  if (twin && !recap.handle) twin = { ...twin, handle: null, platform: null };
  const [twinKm, vsKm] = await Promise.all([twin ? distance(id, twin.id) : null, other ? distance(id, other.id) : null]);
  if (twin) twin = { ...twin, distanceKm: twinKm };
  return {
    recap,
    twin,
    clubs,
    channels: toInfo(channels),
    vs: other ? { other, ...compare(recap, other), distanceKm: vsKm } : null,
  };
}

async function distance(a: string, b: string): Promise<number | null> {
  try {
    return await rpc<number | null>("rt_distance", { p_a: a, p_b: b }, 2500);
  } catch {
    return null;
  }
}

export async function siteStats(): Promise<SiteStats | null> {
  if (!dbEnabled()) return null;
  try {
    return await rpc<SiteStats>("rt_site_stats", {}, 2500);
  } catch {
    return null;
  }
}

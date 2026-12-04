// Shared (client + server) Recap Twin logic: item normalization and match scoring.

export type Badge = "" | "top-fan" | "early-sub";
export type Platform = "x" | "instagram" | "reddit" | "tiktok";

export interface RecapItem {
  name: string;
  badge: Badge;
}

/** A Recap as stored / returned by the database (public fields only). */
export interface Recap {
  id: string;
  keys: string[];
  names: string[];
  badges: Badge[];
  title: string | null;
  country: string | null;
  city?: string | null;
  nickname: string | null;
  handle: string | null;
  platform: Platform | null;
  created_at: string;
}

export interface Club {
  key: string;
  name: string;
  badge: Badge;
  count: number;
  fans: number | null;
}

export interface Twin {
  score: number;
  shared: string[];
  nickname: string | null;
  country: string | null;
  city: string | null;
  /** Great-circle km between the two people, when both locations are known. */
  distanceKm: number | null;
  handle: string | null;
  platform: Platform | null;
  title: string | null;
  /** The twin's own result page id (#4 "their card"). */
  id: string;
  /** True if the twin left a handle, even when it's hidden until you share yours. */
  hasHandle: boolean;
}

export interface SiteStats {
  total: number;
  today: number;
  visits?: number;
  visitsToday?: number;
  trending: { name: string; count: number }[];
}

export const MAX_ITEMS = 15;
export const MIN_ITEMS = 3;
export const ITEM_MAX = 48;
export const NICK_MAX = 20;
export const TITLE_MAX = 60;
export const HASHTAG = "#YouTubeRecap";
export const BRAND = "Recap Twin";

export const PLATFORMS: Record<Platform, { label: string; url: (h: string) => string; prefix: string }> = {
  x: { label: "X", url: (h) => `https://x.com/${h}`, prefix: "@" },
  instagram: { label: "Instagram", url: (h) => `https://instagram.com/${h}`, prefix: "@" },
  tiktok: { label: "TikTok", url: (h) => `https://tiktok.com/@${h}`, prefix: "@" },
  reddit: { label: "Reddit", url: (h) => `https://reddit.com/user/${h}`, prefix: "u/" },
};

export const isPlatform = (v: unknown): v is Platform => typeof v === "string" && v in PLATFORMS;
export const isBadge = (v: unknown): v is Badge => v === "" || v === "top-fan" || v === "early-sub";

export function cleanText(s: string, max: number): string {
  return s
    .normalize("NFKC")
    .replace(/[<>{}\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Stable key: case, accents, punctuation and "the" don't matter. "The Sidemen!" → "sidemen". */
export function itemKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/^(the|a|an) /, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 60);
}

export function cleanHandle(h: string): string {
  return h.trim().replace(/^(@|u\/|\/u\/)/i, "").replace(/[^A-Za-z0-9_.]/g, "").slice(0, 30);
}

const weight = (b: Badge | undefined) => (b ? 3 : 1);

/**
 * How alike two Recaps are, 0–99. Weighted Dice overlap (a shared Top Fan
 * creator counts 3×), lifted with a square root so real-world overlaps of a few
 * items read as the meaningful matches they are. Symmetric.
 */
export function matchScore(a: { keys: string[]; badges: Badge[] }, b: { keys: string[]; badges: Badge[] }) {
  const wa = new Map(a.keys.map((k, i) => [k, weight(a.badges[i])]));
  const wb = new Map(b.keys.map((k, i) => [k, weight(b.badges[i])]));
  let shared = 0;
  const sharedKeys: string[] = [];
  for (const [k, w] of wa) {
    const w2 = wb.get(k);
    if (w2 !== undefined) {
      shared += w + w2;
      sharedKeys.push(k);
    }
  }
  const total = [...wa.values()].reduce((s, w) => s + w, 0) + [...wb.values()].reduce((s, w) => s + w, 0);
  if (!total || !shared) return { score: 0, raw: 0, sharedKeys };
  const raw = shared / total;
  return { score: Math.min(99, Math.round(100 * Math.sqrt(raw))), raw, sharedKeys };
}

/** Within this much overlap, a twin you can actually message beats a slightly closer anonymous one. */
const REACHABLE_BONUS = 0.04;
const FOREIGN_BONUS = 0.005;

/**
 * Pick the twin: best overlap, with small nudges toward someone who left a
 * handle (so you can reach them) and someone in another country. The shown
 * % is always the real overlap, never the nudged one.
 */
export function pickTwin(me: Recap, candidates: Recap[]): Twin | null {
  let best: { r: Recap; rank: number; score: number; sharedKeys: string[] } | null = null;
  for (const r of candidates) {
    const m = matchScore(me, r);
    if (!m.raw) continue;
    const foreign = r.country && me.country && r.country !== me.country ? FOREIGN_BONUS : 0;
    const rank = m.raw + (r.handle ? REACHABLE_BONUS : 0) + foreign;
    if (!best || rank > best.rank + 1e-9) best = { r, rank, score: m.score, sharedKeys: m.sharedKeys };
  }
  if (!best) return null;
  const nameOf = new Map(me.keys.map((k, i) => [k, me.names[i]]));
  return {
    id: best.r.id,
    score: best.score,
    shared: best.sharedKeys.map((k) => nameOf.get(k) ?? k),
    nickname: best.r.nickname,
    country: best.r.country,
    city: best.r.city ?? null,
    distanceKm: null,
    handle: best.r.handle,
    platform: best.r.platform,
    hasHandle: Boolean(best.r.handle),
    title: best.r.title,
  };
}

export function compare(a: Recap, b: Recap) {
  const m = matchScore(a, b);
  const nameOf = new Map(a.keys.map((k, i) => [k, a.names[i]]));
  return { score: m.score, shared: m.sharedKeys.map((k) => nameOf.get(k) ?? k) };
}

export function matchLabel(score: number): string {
  if (score >= 85) return "Basically the same person";
  if (score >= 70) return "Same algorithm, different body";
  if (score >= 55) return "Scarily similar";
  if (score >= 40) return "Strong overlap";
  if (score >= 25) return "Some shared obsessions";
  return "Opposites attract";
}

export function countryLabel(code: string | null | undefined): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "an unknown place";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function countryFlag(code: string | null | undefined): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "🌍";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export function displayName(r: { nickname: string | null; country: string | null; city?: string | null }): string {
  return r.nickname || `A fan in ${r.city || countryLabel(r.country)}`;
}

/** "São Paulo, Brazil" / "Brazil" / "an unknown place". */
export function placeLabel(r: { country: string | null; city?: string | null }): string {
  const c = countryLabel(r.country);
  return r.city && r.country ? `${r.city}, ${c}` : r.city || c;
}

/** "13,600 km apart" / "same city!" / "both in India". */
export function distanceLabel(km: number | null | undefined, a?: { country: string | null }, b?: { country: string | null }): string | null {
  if (km === null || km === undefined) {
    if (a?.country && a.country === b?.country) return `both in ${countryLabel(a.country)}`;
    return null;
  }
  if (km < 30) return "same city!";
  return `${km.toLocaleString("en-US")} km apart`;
}

export function formatSubs(n: number | null | undefined): string | null {
  if (!n) return null;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return String(n);
}

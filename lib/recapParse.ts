// Turns OCR'd lines from YouTube Recap screenshots into candidate items.
// Pure functions (no DOM), so they can be tested in Node.
import { matchCreator } from "./creators";
import { cleanText, itemKey, ITEM_MAX, type Badge } from "./recap";

export interface OcrLine {
  text: string;
  conf?: number; // 0–100
}

export interface Candidate {
  name: string;
  badge: Badge;
  selected: boolean;
  known: boolean;
}

export interface ParseResult {
  candidates: Candidate[];
  title: string | null;
}

// Whole-line UI labels and chrome seen on Recap cards and share sheets.
const UI_EXACT = new Set(
  [
    "your daily rhythm", "your eras", "your top interests", "top interests", "your top channels", "top channels",
    "your top creators", "top creators", "your top podcasts", "top podcasts", "your top artists", "top artists",
    "your top songs", "top songs", "shorts", "your shorts", "favorite shorts topics", "movie genres", "on repeat",
    "trivia", "scratch to reveal", "scratch here", "morning", "afternoon", "evening", "night", "share", "next",
    "skip", "done", "close", "save", "download", "see all", "tap to continue", "you", "your year", "your recap",
    "most creative year", "most focused year", "most exploratory year", "top fan", "early subscriber", "music",
    "podcasts", "videos", "watch", "liked", "subscribed", "subscribe", "creator", "creators", "channel", "channels",
    "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november",
    "december", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
    "jan feb", "mar apr", "may jun", "jul aug", "sep oct", "nov dec", "and", "the", "of",
    "youre a", "you are a", "youre", "you are", "one of", "congrats", "congratulations", "thank you", "thanks for watching",
  ].map((s) => s.replace(/[^a-z ]/g, "")),
);
const UI_CONTAINS = /(youtube|recap|\.com|www\.|https?:|#\w|ai can make mistakes|which topic|early in the year|you watched|watched the most|test your memory|swipe|tap to|minutes|hours|share your|instagram story)/i;
// No leading \b: OCR often glues words ("You're aTop fan").
const BADGE_RE = /(top\s*fans?\b|top\s*5[,.]?\s*000|early\s*sub(scriber)?\b)/i;
const YEAR_OF_RE = /\b(year of [\p{L}&,' -]{3,48})/iu;

function tidy(raw: string): string {
  return cleanText(raw, 80)
    .replace(/^[\s\-–—•·*>|#№]+/, "")
    .replace(/^\(?\d{1,2}[.):\]]?\s+/, "") // "1. ", "02 ", "(3) "
    .replace(/^#\d+\s*/, "")
    .replace(/[\s\-–—•·*|:;,.]+$/, "")
    .replace(/[|]/g, "")
    .trim();
}

function looksLikeText(s: string): boolean {
  const letters = (s.match(/\p{L}/gu) ?? []).length;
  if (letters < 3) return false;
  const ok = (s.match(/[\p{L}\p{N}\s&'’.+!-]/gu) ?? []).length;
  if (ok / s.length < 0.88) return false;
  const words = s.split(/\s+/);
  if (words.length > 7) return false;
  const singles = words.filter((w) => w.length === 1 && !/^[&aI+]$/.test(w)).length;
  if (singles > words.length / 3) return false;
  if (/(.)\1{3,}/.test(s)) return false; // "llll", "----"
  return true;
}

function isUi(s: string): boolean {
  const k = s.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  if (!k) return true;
  if (UI_EXACT.has(k)) return true;
  if (/^(19|20)\d\d$/.test(s.trim())) return true;
  return UI_CONTAINS.test(s);
}

function capitalize(s: string): string {
  return s.length && s === s.toLowerCase() ? s[0].toUpperCase() + s.slice(1) : s;
}

export function parseRecapLines(lines: OcrLine[]): ParseResult {
  let title: string | null = null;
  const rows: { text: string; conf: number }[] = [];
  for (const l of lines) {
    const text = tidy(l.text);
    if (!text) continue;
    const prev = rows[rows.length - 1];
    // A wrapped item continues on the next line in lowercase: "Ancient Greek" + "philosophy".
    if (prev && /^\p{Ll}/u.test(text) && !BADGE_RE.test(prev.text) && !BADGE_RE.test(text) && !isUi(prev.text) && prev.text.length + text.length < ITEM_MAX) {
      prev.text = `${prev.text} ${text}`;
      prev.conf = Math.min(prev.conf, l.conf ?? 80);
      continue;
    }
    rows.push({ text, conf: l.conf ?? 80 });
  }
  const out = new Map<string, Candidate & { order: number }>();

  const add = (rawName: string, conf: number, badge: Badge, order: number) => {
    let name = tidy(rawName);
    if (!name || isUi(name) || !looksLikeText(name)) return false;
    const known = matchCreator(name);
    if (known) name = known;
    name = capitalize(name).slice(0, ITEM_MAX);
    const key = itemKey(name);
    if (!key || key.length < 2) return false;
    const prev = out.get(key);
    if (prev) {
      if (badge && !prev.badge) prev.badge = badge;
      prev.selected = prev.selected || Boolean(badge);
      return true;
    }
    const clean = /^[\p{L}\p{N}][\p{L}\p{N}\s&'’.!+-]*$/u.test(name);
    out.set(key, { name, badge, known: Boolean(known), selected: Boolean(known) || Boolean(badge) || (clean && conf >= 72), order });
    return true;
  };

  rows.forEach((row, i) => {
    const t = row.text;
    const year = t.match(YEAR_OF_RE);
    if (year && !title) {
      title = capitalize(tidy(year[1])).slice(0, 60);
      return;
    }
    const badgeMatch = t.match(BADGE_RE);
    if (badgeMatch) {
      const badge: Badge = /early/i.test(badgeMatch[0]) ? "early-sub" : "top-fan";
      // "Top fan of MrBeast" / "MrBeast · Top fan"
      const rest = t
        .replace(BADGE_RE, " ")
        .replace(/\b(you'?re|you are|one of|a|an|the|of|for|among|fans?|status|badge|their|your|his|her|this|creators?'?s?)\b/gi, " ")
        .replace(/(you'?re|their|your)\s*a?$/i, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (rest && add(rest, row.conf, badge, i)) return;
      // Otherwise the creator is on a neighbouring line.
      // Prefer a known creator nearby, then the line below ("Top fan" / "MrBeast"), then above.
      const near = [i + 1, i - 1, i + 2, i - 2]
        .map((j) => ({ j, n: rows[j] }))
        .filter(({ n }) => n && !BADGE_RE.test(n.text) && !YEAR_OF_RE.test(n.text) && !isUi(n.text));
      const ordered = [...near.filter(({ n }) => matchCreator(n.text)), ...near];
      for (const { j, n } of ordered) if (add(n.text, n.conf, badge, j)) return;
      return;
    }
    if (row.conf < 45) return;
    add(t, row.conf, "", i);
  });

  const candidates = [...out.values()]
    .sort((a, b) => Number(b.selected) - Number(a.selected) || a.order - b.order)
    .slice(0, 24)
    .map((c) => ({ name: c.name, badge: c.badge, selected: c.selected, known: c.known }));
  return { candidates, title };
}

/** Merge parses from several screenshots, keeping the first spelling and any badge. */
export function mergeParses(parts: ParseResult[]): ParseResult {
  const map = new Map<string, Candidate>();
  let title: string | null = null;
  for (const p of parts) {
    title ??= p.title;
    for (const c of p.candidates) {
      const k = itemKey(c.name);
      const prev = map.get(k);
      if (!prev) map.set(k, { ...c });
      else {
        prev.badge ||= c.badge;
        prev.selected ||= c.selected;
        prev.known ||= c.known;
      }
    }
  }
  return { candidates: [...map.values()].slice(0, 30), title };
}

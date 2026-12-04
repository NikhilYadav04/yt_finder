"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { SiteStats } from "@/lib/recap";

let shared: Promise<SiteStats | null> | null = null;

/** Count this visit once per browser session, before reading stats so the number includes you. */
async function countVisit() {
  try {
    if (sessionStorage.getItem("rt:v")) return;
    sessionStorage.setItem("rt:v", "1");
    await fetch("/api/visit", { method: "POST" });
  } catch {
    /* private mode / offline: just don't count */
  }
}

function loadStats(): Promise<SiteStats | null> {
  shared ??= countVisit().then(() => fetch("/api/stats"))
    .then((r) => r.json())
    .then((j) => (j.enabled ? (j.site as SiteStats) : null))
    .catch(() => null);
  return shared;
}

export function useSiteStats() {
  const [s, setS] = useState<SiteStats | null>(null);
  useEffect(() => {
    let alive = true;
    loadStats().then((v) => alive && setS(v));
    return () => {
      alive = false;
    };
  }, []);
  return s;
}

/** Counts up from 0 on first render, once. */
function useCountUp(target: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!target) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1200);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return n;
}

/** Small pill for the header: "● 12,483 twins found". */
export function CounterPill() {
  const s = useSiteStats();
  const n = useCountUp(s?.total ?? 0);
  if (!s || s.total < MIN_TWINS) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] text-muted">
      <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-success" />
      <strong className="font-semibold text-fg tabular-nums">{n.toLocaleString("en-US")}</strong>
      <span className="hidden sm:inline">Recaps matched</span>
    </span>
  );
}

/** The big hero counter. Below the threshold it invites people to be early instead. */
export function HeroCounter({ threshold = 30 }: { threshold?: number }) {
  const s = useSiteStats();
  const n = useCountUp(s && s.total >= threshold ? s.total : 0);
  if (!s) return <div className="h-[52px]" aria-hidden />;
  if (s.total < threshold)
    return (
      <p className="flex items-center gap-2 text-[15px] text-muted">
        <span aria-hidden className="size-2 animate-pulse rounded-full bg-success" /> Just launched. Get in early and be someone&rsquo;s twin.
      </p>
    );
  return (
    <div aria-live="polite">
      <p className="flex items-center gap-2.5">
        <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-success" />
        <span className="text-[34px] font-extrabold leading-none tracking-tight tabular-nums">{n.toLocaleString("en-US")}</span>
        <span className="text-[15px] font-medium text-muted">people found their Recap Twin</span>
      </p>
      {s.today > 0 && <p className="ml-5 mt-1 text-[13px] text-muted">{s.today.toLocaleString("en-US")} in the last 24 hours</p>}
    </div>
  );
}

export function Trending() {
  const s = useSiteStats();
  if (!s || s.trending.length < 3) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">Most Top Fans here this week:</span>
      {s.trending.slice(0, 6).map((t) => (
        <span key={t.name} className="rounded-full border border-line px-3 py-1 text-[13px]">
          <span className="text-accent">★</span> {t.name} <span className="text-muted tabular-nums">{t.count}</span>
        </span>
      ))}
    </div>
  );
}

// Real numbers only. Below these, the banner shows a launch message instead of a small count.
const MIN_VISITS = 100;
const MIN_TWINS = 25;

/** Full-width strip at the very top of every page: visitors + twins found. */
export function TopBanner() {
  const s = useSiteStats();
  const live = Boolean(s && (s.visits ?? 0) >= MIN_VISITS);
  const visits = useCountUp(live ? (s?.visits ?? 0) : 0);
  const twins = useCountUp(live ? (s?.total ?? 0) : 0);
  return (
    <div className="relative z-10 h-9 w-full border-b border-accent/20 bg-[linear-gradient(90deg,rgba(240,68,78,0.10),rgba(240,68,78,0.22),rgba(240,68,78,0.10))]">
      <div className={`mx-auto flex h-full max-w-[1120px] items-center justify-center gap-2 px-4 text-[13px] transition-opacity duration-500 sm:gap-3 ${s !== null ? "opacity-100" : "opacity-0"}`} aria-live="polite">
        <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-success shadow-[0_0_8px_#70c99a]" />
        {!live ? (
          <span className="truncate">
            <strong className="font-extrabold">🚀 Just launched for YouTube Recap 2026</strong>
            <span className="text-fg/80"> · be one of the first to find your twin</span>
          </span>
        ) : (
        <span className="truncate">
          <strong className="font-extrabold tabular-nums">{visits.toLocaleString("en-US")}</strong>
          <span className="text-fg/80"> people have visited</span>
          {(s?.total ?? 0) >= MIN_TWINS && (
            <>
              <span className="text-fg/40"> · </span>
              <strong className="font-extrabold tabular-nums">{twins.toLocaleString("en-US")}</strong>
              <span className="text-fg/80"> found their twin</span>
            </>
          )}
        </span>
        )}
        <Link href="/" className="hidden shrink-0 font-semibold text-accent hover:underline sm:inline">
          Find yours →
        </Link>
      </div>
    </div>
  );
}

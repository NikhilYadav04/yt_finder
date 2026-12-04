"use client";

import { useEffect, useState } from "react";
import { countryFlag, displayName, distanceLabel, matchLabel, placeLabel, type Twin } from "@/lib/recap";

/** Full-screen, screen-recordable reveal: scanning → % → who. */
export default function TwinReveal({ twin, pool, vs, onDone }: { twin: Twin | null; pool: number; vs?: { name: string; score: number } | null; onDone: () => void }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = vs ? vs.score : (twin?.score ?? 0);
  const [phase, setPhase] = useState(reduced ? 3 : 0);
  const [scan, setScan] = useState(reduced ? pool : 0);
  const [n, setN] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const e = t - start;
      setScan(Math.round(pool * Math.min(1, e / 1300)));
      if (e > 1500) {
        const p = Math.min(1, (e - 1500) / 1300);
        setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      }
      if (e < 2900) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const t1 = setTimeout(() => setPhase(1), 1500);
    const t2 = setTimeout(() => setPhase(2), 3100);
    const t3 = setTimeout(() => setPhase(3), 3800);
    return () => {
      cancelAnimationFrame(raf);
      [t1, t2, t3].forEach(clearTimeout);
    };
  }, [reduced, pool, target]);

  const none = !vs && !twin;

  return (
    <div role="dialog" aria-modal="true" aria-label="Your Recap Twin" className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg/97 px-6 text-center backdrop-blur">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_400px_at_50%_35%,rgba(240,68,78,0.22),transparent_70%)]" />
      <p className="relative text-xs font-semibold uppercase tracking-[0.24em] text-muted">
        {phase === 0 ? `Comparing with ${scan.toLocaleString("en-US")} Recaps…` : vs ? `You × ${vs.name}` : "Your Recap Twin"}
      </p>

      {none ? (
        <div className={`relative mt-6 max-w-md transition-all duration-500 ${phase >= 1 ? "opacity-100" : "opacity-0"}`}>
          <p className="text-5xl font-extrabold tracking-tight">You&rsquo;re early.</p>
          <p className="mt-4 text-lg text-muted">Nobody here shares your Recap yet. Your twin will show up as more people join. Share your link to speed it up.</p>
        </div>
      ) : (
        <>
          <div className={`relative mt-4 flex items-baseline justify-center font-extrabold leading-none tracking-[-0.06em] tabular-nums transition-opacity duration-300 ${phase >= 1 ? "opacity-100" : "opacity-0"}`} aria-live="polite">
            <span className="text-[150px] sm:text-[200px]">{n}</span>
            <span className="text-[70px] text-accent sm:text-[90px]">%</span>
          </div>
          <p className={`relative mt-2 text-xl font-bold transition-all duration-500 ${phase >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>{matchLabel(target)}</p>
          {twin && !vs && (
            <div className={`relative mt-8 transition-all duration-500 ${phase >= 2 ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}>
              <p className="text-6xl">{countryFlag(twin.country)}</p>
              <p className="mt-3 text-3xl font-extrabold tracking-tight">{displayName(twin)}</p>
              <p className="mt-1 text-muted">{placeLabel(twin)}</p>
              {twin.distanceKm !== null && <p className="mt-3 inline-flex rounded-full border border-accent/50 bg-accent/15 px-4 py-1 text-sm font-bold">{distanceLabel(twin.distanceKm)}</p>}
            </div>
          )}
        </>
      )}

      <button
        type="button"
        onClick={onDone}
        className={`relative mt-12 h-12 rounded-[10px] bg-accent px-7 font-semibold text-white transition-all duration-500 hover:bg-accent-strong ${phase >= 3 ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {none ? "Get my link" : "See what we share"}
      </button>
      <button type="button" onClick={onDone} className="absolute right-5 top-5 text-sm text-muted hover:text-fg">
        Skip
      </button>
    </div>
  );
}

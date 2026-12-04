"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Lock, Plus, Sparkles, Star, X } from "lucide-react";
import type { Candidate } from "@/lib/recapParse";
import { cleanHandle, cleanText, ITEM_MAX, itemKey, MAX_ITEMS, MIN_ITEMS, NICK_MAX, PLATFORMS, TITLE_MAX, type Badge, type Platform } from "@/lib/recap";
import { matchCreator } from "@/lib/creators";
import { newToken, saveMine } from "@/lib/share";
import { inputCls } from "./ui";

type Step = "pick" | "reading" | "confirm" | "saving";
const MAX_FILES = 3;
const MAX_MB = 20;

const nextBadge = (b: Badge): Badge => (b === "" ? "top-fan" : b === "top-fan" ? "early-sub" : "");

export default function RecapFlow({ compareWith }: { compareWith?: { id: string; name: string } }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("pick");
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [items, setItems] = useState<Candidate[]>([]);
  const [title, setTitle] = useState("");
  const [nick, setNick] = useState("");
  const [platform, setPlatform] = useState<Platform>("x");
  const [handle, setHandle] = useState("");
  const [draft, setDraft] = useState("");
  const [showCity, setShowCity] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const warmed = useRef(false);

  const selected = items.filter((i) => i.selected);

  function warm() {
    if (warmed.current) return;
    warmed.current = true;
    import("@/lib/ocr").then((m) => m.warmUpOcr());
  }

  async function onFiles(list: FileList | File[] | null) {
    setError("");
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/")).slice(0, MAX_FILES);
    if (!files.length) return setError("Pick a screenshot (PNG or JPG).");
    if (files.some((f) => f.size > MAX_MB * 1024 * 1024)) return setError(`Use images under ${MAX_MB} MB.`);
    thumbs.forEach(URL.revokeObjectURL);
    setThumbs(files.map((f) => URL.createObjectURL(f)));
    setStep("reading");
    setProgress(0);
    try {
      const { readRecapScreenshots } = await import("@/lib/ocr");
      const res = await readRecapScreenshots(files, setProgress);
      setItems((prev) => mergeIn(prev, res.candidates));
      if (res.title && !title) setTitle(res.title);
      const n = res.candidates.filter((c) => c.selected).length;
      setNote(
        n >= MIN_ITEMS
          ? `Found ${n} things. Untick anything that isn't from your Recap, tap ★ on creators you're a Top Fan of.`
          : "Couldn't read much from that one. Add a few things from your Recap below, or try a sharper screenshot.",
      );
      setStep("confirm");
    } catch (e) {
      setError((e as Error).message || "Couldn't read that image.");
      setStep(items.length ? "confirm" : "pick");
    }
  }

  // Paste a screenshot straight from the clipboard.
  useEffect(() => {
    if (step !== "pick" && step !== "confirm") return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (files.length) {
        e.preventDefault();
        onFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  function addDraft() {
    const name = cleanText(draft, ITEM_MAX);
    if (!name) return;
    const known = matchCreator(name);
    setItems((prev) => mergeIn(prev, [{ name: known ?? name, badge: "", selected: true, known: Boolean(known) }]));
    setDraft("");
  }

  function update(i: number, patch: Partial<Candidate>) {
    setItems((prev) => prev.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  }

  async function submit() {
    setError("");
    if (selected.length < MIN_ITEMS) return setError(`Keep at least ${MIN_ITEMS} things from your Recap.`);
    if (selected.length > MAX_ITEMS) return setError(`Keep your top ${MAX_ITEMS}. Untick a few.`);
    setStep("saving");
    const token = newToken();
    try {
      const res = await fetch("/api/recaps", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: selected.map(({ name, badge }) => ({ name, badge })),
          title: title.trim() || null,
          nickname: nick.trim() || null,
          platform: handle.trim() ? platform : null,
          handle: cleanHandle(handle) || null,
          showCity,
          token,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Something went wrong.");
      saveMine(j.id, token);
      router.push(`/t/${j.id}?new=1${compareWith ? `&vs=${compareWith.id}` : ""}`);
    } catch (e) {
      setError((e as Error).message);
      setStep("confirm");
    }
  }

  const input = (
    <input
      ref={fileInput}
      type="file"
      accept="image/*"
      multiple
      className="sr-only"
      aria-label="Recap screenshots"
      onChange={(e) => {
        onFiles(e.target.files);
        e.target.value = "";
      }}
    />
  );

  if (step === "pick") {
    return (
      <div className="rounded-3xl border border-line bg-surface/80 p-3 shadow-[0_30px_80px_-30px_rgba(240,68,78,0.35)] backdrop-blur">
        <button
          type="button"
          onMouseEnter={warm}
          onFocus={warm}
          onTouchStart={warm}
          onClick={() => fileInput.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            onFiles(e.dataTransfer.files);
          }}
          className="group flex w-full flex-col items-center gap-3 rounded-[20px] border-2 border-dashed border-accent/40 bg-accent/[0.06] px-6 py-9 text-center transition-colors hover:border-accent hover:bg-accent/10"
        >
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-white shadow-lg shadow-accent/30 transition-transform group-hover:scale-105">
            <ImagePlus className="size-7" aria-hidden />
          </span>
          <span className="text-lg font-bold">Drop your Recap screenshots</span>
          <span className="text-sm text-muted">Up to 3 · Top Fan card, Top Interests, anything with names on it</span>
        </button>
        {input}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-1 pt-3 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" aria-hidden /> Read on your device. Never uploaded.
          </span>
          <button type="button" onClick={() => setStep("confirm")} className="font-medium text-fg underline-offset-4 hover:underline">
            No screenshot? Type it in
          </button>
        </div>
        {error && <p role="alert" className="px-3 pb-2 text-sm text-accent-strong">{error}</p>}
      </div>
    );
  }

  if (step === "reading") {
    return (
      <div className="rounded-3xl border border-line bg-surface p-6" aria-live="polite">
        <div className="flex gap-3">
          {thumbs.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element -- local object URL
            <img key={t} src={t} alt="" className="h-28 w-[4.5rem] rounded-lg object-cover ring-1 ring-line" />
          ))}
        </div>
        <p className="mt-5 flex items-center gap-2 font-semibold">
          <Loader2 className="size-4 animate-spin text-accent" aria-hidden /> Reading your Recap on this device…
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-elevated">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-muted">First time takes a few seconds while the reader loads.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">{compareWith ? `Your Recap vs ${compareWith.name}` : "Your Recap"}</h2>
          <p className="mt-1 text-[14px] leading-snug text-muted">
            {note || "Add the creators, topics, artists and podcasts from your Recap. Tap ★ on creators where you got the Top Fan badge."}
          </p>
        </div>
        <button type="button" onClick={() => fileInput.current?.click()} className="shrink-0 text-sm font-medium text-muted underline-offset-4 hover:text-fg hover:underline">
          + Screenshot
        </button>
        {input}
      </div>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Things from your Recap">
        {items.map((it, i) => (
          <li key={itemKey(it.name)} className={`flex items-center rounded-full border text-[14px] transition-colors ${it.selected ? "border-fg/30 bg-elevated" : "border-line text-muted line-through decoration-muted/60"}`}>
            <button type="button" onClick={() => update(i, { selected: !it.selected })} className="py-1.5 pl-3.5 pr-2 font-medium" aria-pressed={it.selected}>
              {it.name}
            </button>
            <button
              type="button"
              onClick={() => update(i, { badge: nextBadge(it.badge), selected: true })}
              title="Top Fan / Early subscriber badge"
              aria-label={`Badge for ${it.name}: ${it.badge || "none"}`}
              className={`flex items-center gap-1 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-bold uppercase tracking-wide ${it.badge ? "text-accent" : "text-muted/60 hover:text-fg"}`}
            >
              <Star className={`size-3.5 ${it.badge ? "fill-accent" : ""}`} aria-hidden />
              {it.badge === "top-fan" ? "Top fan" : it.badge === "early-sub" ? "Early sub" : ""}
            </button>
          </li>
        ))}
      </ul>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          addDraft();
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={ITEM_MAX} placeholder="Add a creator, topic, artist…" aria-label="Add an item" className={inputCls()} />
        <button type="submit" className="inline-flex h-11 shrink-0 items-center gap-1 rounded-[9px] border border-line-strong bg-elevated px-4 text-sm font-semibold hover:bg-[#232731]">
          <Plus className="size-4" aria-hidden /> Add
        </button>
      </form>

      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm [&_summary]:cursor-pointer">
        <summary className="font-medium">Optional: your name & a way for your twin to find you</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={NICK_MAX} placeholder="Nickname (shown to your twin)" aria-label="Nickname" className={inputCls()} />
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} placeholder='Recap title, e.g. "Year of Hobbies"' aria-label="Recap title" className={inputCls()} />
          <div className="flex gap-2 sm:col-span-2">
            <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} aria-label="Social platform" className={`${inputCls()} w-36 shrink-0`}>
              {Object.entries(PLATFORMS).map(([k, p]) => (
                <option key={k} value={k}>{p.label}</option>
              ))}
            </select>
            <input value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={31} placeholder="Handle (public, only if you want)" aria-label="Social handle" className={inputCls()} />
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 text-[13px] text-muted">
          <input type="checkbox" checked={showCity} onChange={(e) => setShowCity(e.target.checked)} className="size-4 accent-[#F0444E]" />
          Show my city (approximate) to matches, and how far apart we are
        </label>
      </details>

      {error && <p role="alert" className="mt-3 text-sm text-accent-strong">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={step === "saving"}
        className="mt-5 inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-accent text-[17px] font-bold text-white shadow-lg shadow-accent/25 transition-colors hover:bg-accent-strong disabled:opacity-70"
      >
        {step === "saving" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
        {compareWith ? `See our match %` : "Find my Recap Twin"}
        <span className="text-sm font-medium text-white/70">({selected.length})</span>
      </button>
      <button type="button" onClick={() => { setItems([]); setStep("pick"); setNote(""); }} className="mt-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <X className="size-3.5" aria-hidden /> Start over
      </button>
    </div>
  );
}

function mergeIn(prev: Candidate[], next: Candidate[]): Candidate[] {
  const out = [...prev];
  const idx = new Map(out.map((c, i) => [itemKey(c.name), i]));
  for (const c of next) {
    const k = itemKey(c.name);
    const i = idx.get(k);
    if (i === undefined) {
      idx.set(k, out.length);
      out.push(c);
    } else out[i] = { ...out[i], badge: out[i].badge || c.badge, selected: out[i].selected || c.selected };
  }
  return out;
}

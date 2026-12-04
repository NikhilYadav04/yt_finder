"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download, Link2, Loader2, Share2, Trash2 } from "lucide-react";
import type { RecapResult } from "@/lib/recapServer";
import { cleanHandle, countryFlag, displayName, distanceLabel, placeLabel, formatSubs, matchLabel, NICK_MAX, PLATFORMS, type Club, type Platform } from "@/lib/recap";
import { inputCls } from "./ui";
import { compareShareText, copyText, downloadBlob, forgetMine, isTouch, matchInviteText, mineToken, renderCard, shareOrCopy, twinShareText } from "@/lib/share";
import ScaleBox from "./ScaleBox";
import TwinCard, { CARD_SIZE, type CardData, type CardFormat } from "./TwinCard";
import TwinReveal from "./TwinReveal";
import { useHost, useOrigin } from "./useHost";
import { useSiteStats } from "./LiveCounter";
import { SponsorBanner, SupportButton } from "./Monetize";

const noop = () => () => {};

function cardData(r: RecapResult, owner: boolean): CardData {
  const { recap, twin, vs, clubs, channels } = r;
  const items = recap.names.map((name, i) => ({ name, badge: recap.badges[i], avatar: channels[recap.keys[i]]?.avatar ?? null }));
  const badged = clubs.find((c) => c.badge);
  return {
    mode: vs ? "vs" : twin ? "twin" : "solo",
    score: vs ? vs.score : (twin?.score ?? null),
    me: { name: recap.nickname || (owner ? "Me" : "Them"), country: recap.country, city: recap.city },
    other: vs
      ? { name: vs.other.nickname || "Friend", country: vs.other.country, city: vs.other.city }
      : twin
        ? { name: twin.nickname || "Twin", country: twin.country, city: twin.city }
        : null,
    distanceKm: vs ? vs.distanceKm : (twin?.distanceKm ?? null),
    shared: vs ? vs.shared : (twin?.shared ?? []),
    items,
    topFan: badged ? { name: badged.name, fans: badged.fans } : null,
    title: recap.title,
  };
}

export default function ResultView({ result, isNew }: { result: RecapResult; isNew: boolean }) {
  const { recap, twin, vs, clubs, channels } = result;
  const router = useRouter();
  const host = useHost();
  const origin = useOrigin();
  const owner = useSyncExternalStore(noop, () => mineToken(recap.id) !== null, () => false);
  const stats = useSiteStats();
  const touch = useSyncExternalStore(noop, isTouch, () => false);
  const [revealDone, setRevealDone] = useState(!isNew);
  const [format, setFormat] = useState<CardFormat>("post");
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const data = cardData(result, owner);
  const pageUrl = `${origin}/t/${recap.id}`;
  const matchUrl = `${origin}/m/${recap.id}`;
  const name = recap.nickname || "this fan";
  const showReveal = owner && !revealDone;

  function finishReveal() {
    setRevealDone(true);
    const u = new URL(window.location.href);
    u.searchParams.delete("new");
    window.history.replaceState(null, "", u.toString());
  }

  function ping(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(null), 2200);
  }

  async function makeImage(): Promise<Blob | null> {
    if (!cardRef.current) return null;
    const { w, h } = CARD_SIZE[format];
    return renderCard(cardRef.current, w, h);
  }

  async function onShareCard() {
    setBusy("card");
    try {
      const blob = await makeImage();
      if (!blob) return;
      const file = new File([blob], `recap-twin-${format}.png`, { type: "image/png" });
      const text = vs ? compareShareText(vs.score, displayName(vs.other)) : twinShareText(twin, clubs.find((c) => c.badge)?.name);
      if (isTouch() && navigator.canShare?.({ files: [file] })) {
        const r = await shareOrCopy({ text, url: matchUrl, file });
        if (r === "copied") ping("Caption copied");
      } else {
        downloadBlob(blob, file.name);
        ping("Card downloaded");
      }
    } catch {
      ping("Couldn't make the image. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function onMatchLink() {
    const r = await shareOrCopy({ text: matchInviteText(recap.nickname), url: matchUrl });
    if (r === "copied") ping("Match link copied. Send it to your group chat");
  }

  async function onDelete() {
    const token = mineToken(recap.id);
    if (!token || !confirm("Delete your Recap from Recap Twin? Your link will stop working.")) return;
    setBusy("delete");
    const res = await fetch(`/api/recaps/${recap.id}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
    if (res?.ok) {
      forgetMine(recap.id);
      router.push("/");
    } else {
      setBusy(null);
      ping("Couldn't delete. Try again.");
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-16 pt-4 sm:px-8">
      {showReveal && <TwinReveal twin={twin} pool={Math.max(stats?.total ?? 0, 1)} vs={vs ? { name: displayName(vs.other), score: vs.score } : null} onDone={finishReveal} />}

      <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.035em] sm:text-[44px]">
        {vs ? (
          <>
            {owner ? "You" : name} × {displayName(vs.other)}: <span className="text-accent">{vs.score}% match</span>
          </>
        ) : twin ? (
          <>
            {owner ? "Your" : `${name}'s`} Recap Twin is <span className="text-accent">{twin.score}%</span> the same
          </>
        ) : (
          <>{owner ? "Your twin hasn't joined yet" : `${name} is looking for their Recap Twin`}</>
        )}
      </h1>
      {!owner && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/m/${recap.id}`} className="inline-flex h-12 items-center rounded-xl bg-accent px-6 font-bold text-white shadow-lg shadow-accent/25 hover:bg-accent-strong">
            How much do you match {recap.nickname || "them"}?
          </Link>
          <Link href="/" className="inline-flex h-12 items-center rounded-xl border border-line-strong px-6 font-semibold hover:bg-surface">
            Find my own twin
          </Link>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div>
          <div className="overflow-hidden rounded-[18px] ring-1 ring-white/10">
            <ScaleBox w={CARD_SIZE[format].w} h={CARD_SIZE[format].h}>
              <TwinCard ref={cardRef} data={data} format={format} host={host} />
            </ScaleBox>
          </div>
          {owner && (
            <>
              <div className="mt-3 flex gap-1 rounded-xl border border-line p-1 text-sm" role="radiogroup" aria-label="Card size">
                {(["post", "story"] as const).map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={format === f} onClick={() => setFormat(f)} className={`flex-1 rounded-lg py-1.5 font-medium ${format === f ? "bg-elevated text-fg" : "text-muted hover:text-fg"}`}>
                    {f === "post" ? "Post 4:5" : "Story 9:16"}
                  </button>
                ))}
              </div>
              <div className="mt-3 grid gap-2.5">
                <button type="button" onClick={onShareCard} disabled={busy === "card"} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent font-bold text-white shadow-lg shadow-accent/25 hover:bg-accent-strong disabled:opacity-70">
                  {busy === "card" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : touch ? <Share2 className="size-5" aria-hidden /> : <Download className="size-5" aria-hidden />}
                  {touch ? "Share my card" : "Download PNG"}
                </button>
                <button type="button" onClick={onMatchLink} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-elevated font-semibold hover:bg-[#232731]">
                  <Link2 className="size-5" aria-hidden /> Send my match link
                </button>
                <p className="text-center text-[13px] text-muted">Friends who open it see how much their YouTube matches yours.</p>
              </div>
            </>
          )}
          {flash && (
            <p role="status" className="mt-3 flex items-center justify-center gap-1.5 text-sm text-success">
              <Check className="size-4" aria-hidden /> {flash}
            </p>
          )}
        </div>

        <div className="space-y-6">
          {owner && revealDone && !recap.handle && <ContactPrompt id={recap.id} nickname={recap.nickname} twinHasHandle={Boolean(twin?.hasHandle)} onSaved={() => router.refresh()} />}
          {vs && <ComparePanel score={vs.score} shared={vs.shared} other={displayName(vs.other)} where={[placeLabel(recap), distanceLabel(vs.distanceKm, recap, vs.other), placeLabel(vs.other)]} />}
          <TwinPanel twin={twin} owner={owner} iShared={Boolean(recap.handle)} onInvite={onMatchLink} myPlace={placeLabel(recap)} myCountry={recap.country} />
          <ClubsPanel clubs={clubs} channels={channels} owner={owner} />
          <SponsorBanner />
          {owner && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted">
              <span>
                Your page: <button type="button" className="underline underline-offset-4 hover:text-fg" onClick={() => copyText(pageUrl).then(() => ping("Link copied"))}>copy link</button>. Your twin updates as people join.
              </span>
              <button type="button" onClick={onDelete} disabled={busy === "delete"} className="inline-flex items-center gap-1 hover:text-accent-strong">
                <Trash2 className="size-3.5" aria-hidden /> Delete my entry
              </button>
            </div>
          )}
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="font-semibold">Enjoying this?</p>
            <p className="mt-1 text-[14px] text-muted">It&rsquo;s free and ad-light, run by one person. A coffee keeps the servers on through Recap season.</p>
            <div className="mt-3">
              <SupportButton />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function ComparePanel({ score, shared, other, where }: { score: number; shared: string[]; other: string; where: [string, string | null, string] }) {
  return (
    <section className="rounded-2xl border border-accent/40 bg-accent/[0.07] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Head to head</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight">
        {score}% · {matchLabel(score)}
      </p>
      <Where me={where[0]} gap={where[1]} them={where[2]} themLabel={other} />
      <p className="mt-2 text-[14px] text-muted">{shared.length ? `You and ${other} both have:` : `You and ${other} share nothing. Impressive.`}</p>
      {shared.length > 0 && <Chips names={shared} />}
    </section>
  );
}

/** #1: ask for a handle right after the reveal, while it's exciting. Unlocks the twin's handle (#2). */
function ContactPrompt({ id, nickname, twinHasHandle, onSaved }: { id: string; nickname: string | null; twinHasHandle: boolean; onSaved: () => void }) {
  const [platform, setPlatform] = useState<Platform>("x");
  const [handle, setHandle] = useState("");
  const [nick, setNick] = useState(nickname ?? "");
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const [err, setErr] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const h = cleanHandle(handle);
    if (!h) return setErr("Enter your handle.");
    const token = mineToken(id);
    if (!token) return;
    setState("saving");
    setErr("");
    const res = await fetch(`/api/recaps/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, platform, handle: h, nickname: nick.trim() || null }),
    }).catch(() => null);
    if (res?.ok) onSaved();
    else {
      setState("error");
      setErr((await res?.json().catch(() => null))?.error ?? "Couldn't save. Try again.");
    }
  }

  return (
    <section className="animate-rise rounded-2xl border-2 border-accent/50 bg-accent/[0.08] p-5">
      <p className="text-lg font-extrabold tracking-tight">{twinHasHandle ? "🔒 Your twin left their @. Add yours to see it." : "Want your twin to find you?"}</p>
      <p className="mt-1 text-[14px] text-muted">
        It&rsquo;s a swap: you see your twin&rsquo;s @ only once you share yours. Yours is shown to the people you match with.
      </p>
      <form onSubmit={save} className="mt-4 grid gap-2.5 sm:grid-cols-[8.5rem_1fr]">
        <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} aria-label="Social platform" className={inputCls()}>
          {Object.entries(PLATFORMS).map(([k, p]) => (
            <option key={k} value={k}>{p.label}</option>
          ))}
        </select>
        <input value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={31} placeholder="@yourhandle" aria-label="Your handle" className={inputCls(err)} />
        {!nickname && <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={NICK_MAX} placeholder="Nickname (optional)" aria-label="Nickname" className={`${inputCls()} sm:col-span-2`} />}
        <button type="submit" disabled={state === "saving"} className="inline-flex h-11 items-center justify-center gap-2 rounded-[9px] bg-accent font-bold text-white hover:bg-accent-strong disabled:opacity-70 sm:col-span-2">
          {state === "saving" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {twinHasHandle ? "Share mine & unlock theirs" : "Let my twin find me"}
        </button>
      </form>
      {err && <p role="alert" className="mt-2 text-sm text-accent-strong">{err}</p>}
    </section>
  );
}

function TwinPanel({ twin, owner, iShared, onInvite, myPlace, myCountry }: { twin: RecapResult["twin"]; owner: boolean; iShared: boolean; onInvite: () => void; myPlace: string; myCountry: string | null }) {
  if (!twin) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Recap Twin</p>
        <p className="mt-2 text-lg font-bold">No one here shares {owner ? "your" : "this"} Recap yet.</p>
        <p className="mt-1 text-[14px] text-muted">Twins update live. The more people join, the closer the match gets.</p>
        {owner && (
          <button type="button" onClick={onInvite} className="mt-4 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-strong">
            Invite people to match
          </button>
        )}
      </section>
    );
  }
  const p = twin.platform ? PLATFORMS[twin.platform] : null;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-success" /> {owner ? "Your" : "Their"} Recap Twin
      </p>
      <div className="mt-3 flex items-center gap-4">
        <span className="text-5xl" aria-hidden>{countryFlag(twin.country)}</span>
        <div className="min-w-0">
          <p className="truncate text-xl font-extrabold tracking-tight">{displayName(twin)}</p>
          <p className="text-[14px] text-muted">
            {placeLabel(twin)} · {twin.score}% match
          </p>
          {p && twin.handle ? (
            <a href={p.url(twin.handle)} target="_blank" rel="noopener nofollow ugc" className="mt-1 inline-block text-[14px] font-semibold text-accent hover:underline">
              Say hi on {p.label}: {p.prefix}{twin.handle}
            </a>
          ) : twin.hasHandle && !iShared ? (
            <p className="mt-1 text-[14px] font-medium text-fg">🔒 Left their @ · {owner ? "share yours above to see it" : "hidden"}</p>
          ) : (
            <p className="mt-1 text-[14px] text-muted">Didn&rsquo;t leave a handle (yet)</p>
          )}
        </div>
      </div>
      <Where me={myPlace} gap={distanceLabel(twin.distanceKm, { country: myCountry }, twin)} them={placeLabel(twin)} meLabel={owner ? "You" : "Them"} />
      {twin.title && <p className="mt-3 text-[14px]"><span className="text-muted">Their Recap title:</span> <strong>{twin.title}</strong></p>}
      <p className="mt-4 text-[14px] text-muted">You both have:</p>
      <Chips names={twin.shared} />
      <Link href={`/t/${twin.id}`} className="mt-4 inline-flex text-[14px] font-semibold text-accent hover:underline">
        See their card →
      </Link>
    </section>
  );
}

function ClubsPanel({ clubs, channels, owner }: { clubs: Club[]; channels: RecapResult["channels"]; owner: boolean }) {
  if (!clubs.length) return null;
  const badged = clubs.filter((c) => c.badge);
  const rest = clubs.filter((c) => !c.badge);
  const rarest = [...clubs].sort((a, b) => a.count - b.count)[0];
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{owner ? "Your" : "Their"} people on Recap Twin</p>
      {badged.length > 0 && (
        <ul className="mt-3 space-y-2.5">
          {badged.map((c) => {
            const ch = channels[c.key];
            return (
              <li key={c.key} className="flex items-center gap-3 rounded-xl bg-elevated p-3">
                {ch?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- YouTube channel avatar
                  <img src={ch.avatar} alt="" referrerPolicy="no-referrer" className="size-11 shrink-0 rounded-full" />
                ) : (
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/15 font-extrabold text-accent">{c.name[0]}</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    <span className="text-accent">★</span> {c.badge === "early-sub" ? "Early subscriber" : "Top Fan"} of {c.name}
                    {formatSubs(ch?.subs) && <span className="font-normal text-muted"> · {formatSubs(ch?.subs)} subs</span>}
                  </p>
                  <p className="text-[13px] text-muted">
                    {c.badge === "top-fan" ? "1 of only 5,000 worldwide. " : ""}
                    <strong className="text-fg tabular-nums">{(c.fans ?? 0).toLocaleString("en-US")}</strong> other {c.name} top fans are here
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {rest.length > 0 && (
        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {rest.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-[14px] odd:bg-white/[0.03]">
              <span className="truncate">{c.name}</span>
              <span className="shrink-0 text-muted tabular-nums">{c.count ? `+${c.count.toLocaleString("en-US")}` : "only you"}</span>
            </li>
          ))}
        </ul>
      )}
      {rarest && clubs.length >= 3 && (
        <p className="mt-4 text-[14px]">
          <span className="text-muted">Rarest in {owner ? "your" : "their"} Recap:</span> <strong>{rarest.name}</strong>
          <span className="text-muted"> {rarest.count ? `(${rarest.count} others)` : "(nobody else!)"}</span>
        </p>
      )}
    </section>
  );
}

/** "You · Mumbai, India  ── 13,742 km ──  Twin · São Paulo, Brazil" */
function Where({ me, gap, them, meLabel = "You", themLabel = "Twin" }: { me: string; gap: string | null; them: string; meLabel?: string; themLabel?: string }) {
  return (
    <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl bg-elevated px-4 py-3 text-[13px]">
      <div className="min-w-0">
        <p className="text-muted">{meLabel}</p>
        <p className="truncate font-semibold">{me}</p>
      </div>
      <div className="flex flex-col items-center text-center">
        <span aria-hidden className="h-px w-12 bg-accent/60" />
        <span className="mt-1 whitespace-nowrap font-bold text-accent">{gap ?? "?"}</span>
      </div>
      <div className="min-w-0 text-right">
        <p className="truncate text-muted">{themLabel}</p>
        <p className="truncate font-semibold">{them}</p>
      </div>
    </div>
  );
}

function Chips({ names }: { names: string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {names.map((n) => (
        <li key={n} className="rounded-full border border-line-strong bg-elevated px-3 py-1 text-[14px] font-medium">
          {n}
        </li>
      ))}
    </ul>
  );
}

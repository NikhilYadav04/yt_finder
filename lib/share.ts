import { toBlob } from "html-to-image";
import { countryLabel, HASHTAG, type Twin } from "./recap";

async function waitForAssets(node: HTMLElement) {
  if (document.fonts?.ready) await document.fonts.ready;
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) =>
      img.complete ? Promise.resolve() : new Promise((r) => img.addEventListener("load", r, { once: true })),
    ),
  );
}

/** Render only the card element to a PNG blob at its native size. */
export async function renderCard(node: HTMLElement, w: number, h: number): Promise<Blob> {
  await waitForAssets(node);
  const opts = { width: w, height: h, pixelRatio: 1, cacheBust: true, style: { transform: "none", margin: "0" } };
  // Safari sometimes drops fonts on the first pass; a warm-up render fixes it.
  await toBlob(node, opts).catch(() => null);
  const blob = await toBlob(node, opts);
  if (!blob) throw new Error("Could not create the image.");
  return blob;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/** Native share sheet on phones (with the image when possible); clipboard on desktop. */
export async function shareOrCopy(opts: { text: string; url: string; file?: File }): Promise<"shared" | "copied" | "failed"> {
  if (isTouch() && navigator.share) {
    try {
      const data: ShareData = { text: opts.text, url: opts.url };
      if (opts.file && navigator.canShare?.({ files: [opts.file] })) data.files = [opts.file];
      await navigator.share(data);
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "failed";
    }
  }
  return (await copyText(`${opts.text} ${opts.url}`)) ? "copied" : "failed";
}

export function twinShareText(twin: Twin | null, top?: string): string {
  if (!twin) return `I dropped my YouTube Recap to find my Recap Twin${top ? ` (${top} fans, where you at?)` : ""}. Find yours: ${HASHTAG}`;
  const where = twin.country ? ` in ${countryLabel(twin.country)}` : "";
  return `My YouTube Recap Twin is ${twin.score}% the same as me, and lives${where || " somewhere"}. We both watch ${twin.shared.slice(0, 2).join(" & ")}. Find yours: ${HASHTAG}`;
}

export function matchInviteText(nick: string | null): string {
  return `How much does your YouTube match mine? Drop your Recap and see our % ${nick ? `(from ${nick}) ` : ""}${HASHTAG}`;
}

export function compareShareText(score: number, other: string): string {
  return `${other} and I are a ${score}% YouTube match. Test yours: ${HASHTAG}`;
}

// ---- Ownership: the delete token lives only in this browser. ----
const MINE = "rt:mine";
export function saveMine(id: string, token: string) {
  try {
    const m = JSON.parse(localStorage.getItem(MINE) || "{}");
    m[id] = token;
    localStorage.setItem(MINE, JSON.stringify(m));
  } catch {
    /* private mode */
  }
}
export function mineToken(id: string): string | null {
  try {
    return JSON.parse(localStorage.getItem(MINE) || "{}")[id] ?? null;
  } catch {
    return null;
  }
}
export function forgetMine(id: string) {
  try {
    const m = JSON.parse(localStorage.getItem(MINE) || "{}");
    delete m[id];
    localStorage.setItem(MINE, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}
export function newToken(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

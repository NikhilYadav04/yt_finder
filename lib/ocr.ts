// On-device OCR for Recap screenshots. Tesseract.js (engine + English model) is
// fetched from jsDelivr on first use; the image itself never leaves the browser.
import { mergeParses, parseRecapLines, type OcrLine, type ParseResult } from "./recapParse";

const CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js";

/* eslint-disable @typescript-eslint/no-explicit-any */
type TWorker = { recognize: (img: any, opts?: any, output?: any) => Promise<{ data: any }> };

let lib: Promise<any> | null = null;
let worker: Promise<TWorker> | null = null;
let progressCb: ((p: number) => void) | null = null;

function loadLib(): Promise<any> {
  if (lib) return lib;
  lib = new Promise((resolve, reject) => {
    const w = window as any;
    if (w.Tesseract) return resolve(w.Tesseract);
    const s = document.createElement("script");
    s.src = CDN;
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onload = () => (w.Tesseract ? resolve(w.Tesseract) : reject(new Error("OCR failed to load")));
    s.onerror = () => {
      lib = null;
      reject(new Error("Couldn't load the text reader. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return lib;
}

function getWorker(): Promise<TWorker> {
  if (worker) return worker;
  worker = loadLib()
    .then((T) =>
      T.createWorker("eng", 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === "recognizing text") progressCb?.(m.progress);
        },
      }),
    )
    .catch((e) => {
      worker = null;
      throw e;
    });
  return worker;
}

/** Start downloading the OCR engine early (e.g. when the upload button is hovered). */
export function warmUpOcr() {
  getWorker().catch(() => {});
}

async function toCanvas(file: Blob, invert: boolean): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const target = Math.min(1400, Math.max(1000, bmp.width));
  const scale = target / bmp.width;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    g = Math.max(0, Math.min(255, (g - 128) * 1.35 + 128)); // contrast
    if (invert) g = 255 - g;
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function linesOf(data: any): OcrLine[] {
  const fromBlocks: OcrLine[] = (data.blocks ?? []).flatMap((b: any) =>
    (b.paragraphs ?? []).flatMap((p: any) => (p.lines ?? []).map((l: any) => ({ text: String(l.text ?? ""), conf: l.confidence }))),
  );
  if (fromBlocks.length) return fromBlocks;
  if (Array.isArray(data.lines) && data.lines.length) return data.lines.map((l: any) => ({ text: String(l.text), conf: l.confidence }));
  return String(data.text ?? "")
    .split("\n")
    .map((text) => ({ text }));
}

async function readOne(file: Blob): Promise<ParseResult> {
  const w = await getWorker();
  const pass = async (invert: boolean) => {
    const { data } = await w.recognize(await toCanvas(file, invert), {}, { blocks: true, text: true });
    return parseRecapLines(linesOf(data));
  };
  const first = await pass(false);
  if (first.candidates.filter((c) => c.selected).length >= 4) return first;
  // Light text on dark/colourful cards: try again inverted.
  return mergeParses([first, await pass(true)]);
}

/** Read 1–3 screenshots. onProgress gets 0..1 across all files. */
export async function readRecapScreenshots(files: Blob[], onProgress?: (p: number) => void): Promise<ParseResult> {
  const parts: ParseResult[] = [];
  for (let i = 0; i < files.length; i++) {
    progressCb = (p) => onProgress?.((i + Math.min(1, p)) / files.length);
    parts.push(await readOne(files[i]));
  }
  progressCb = null;
  onProgress?.(1);
  return mergeParses(parts);
}

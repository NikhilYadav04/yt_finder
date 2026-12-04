import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Satori rule: every element with more than one child needs display:flex.
export const OG_SIZE = { width: 1200, height: 630 };
const RED = "#F0444E";

const bold = readFile(join(process.cwd(), "assets/fonts/Geist-Bold.ttf"));
const medium = readFile(join(process.cwd(), "assets/fonts/Geist-Medium.ttf"));

async function fonts() {
  return [
    { name: "Geist", data: await bold, weight: 700 as const, style: "normal" as const },
    { name: "Geist", data: await medium, weight: 500 as const, style: "normal" as const },
  ];
}

function Frame({ children, right }: { children: React.ReactNode; right: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0B0C0F", backgroundImage: "radial-gradient(700px 500px at 95% -10%, rgba(240,68,78,0.40), transparent 70%)", color: "#F4F5F7", padding: "56px 72px", fontFamily: "Geist" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", width: 22, height: 22, borderRadius: 11, background: RED }} />
          <div style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>Recap Twin</div>
        </div>
        <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: "#A1A6B0", fontWeight: 500 }}>{right}</div>
      </div>
      {children}
    </div>
  );
}

function Words({ text, accent, size }: { text: string; accent?: string; size: number }) {
  const words = text.split(/\s+/);
  const acc = new Set((accent ?? "").split(/\s+/).filter(Boolean));
  return (
    <div style={{ display: "flex", flexWrap: "wrap", columnGap: Math.round(size * 0.24), fontSize: size, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, maxWidth: 1060 }}>
      {words.map((w, i) => (
        <span key={i} style={{ color: acc.has(w) ? RED : undefined }}>
          {w}
        </span>
      ))}
    </div>
  );
}

function Cta({ label, note }: { label: string; note: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 28, color: "#A1A6B0", fontWeight: 500, marginTop: 36 }}>
      <div style={{ display: "flex", background: RED, color: "white", borderRadius: 12, padding: "14px 26px", fontWeight: 700 }}>{label}</div>
      <div style={{ display: "flex" }}>{note}</div>
    </div>
  );
}

export async function ogHome() {
  return new ImageResponse(
    (
      <Frame right="YOUTUBE RECAP 2026">
        <div style={{ display: "flex", flex: 1 }} />
        <Words text="Who watched exactly what you watched?" accent="exactly" size={92} />
        <Cta label="Find my Recap Twin" note="Drop your Recap · no login · 20 sec" />
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

/** Result link preview: the % big, plus up to 3 shared items. Only public fields. */
export async function ogTwin(d: { score: number | null; name: string | null; shared: string[]; vs: boolean } | null) {
  if (!d) return ogHome();
  if (d.score === null) {
    return new ImageResponse(
      (
        <Frame right="RECAP TWIN">
          <div style={{ display: "flex", flex: 1 }} />
          <Words text={`${d.name ?? "This fan"} is looking for their Recap Twin. Is it you?`} accent="you?" size={76} />
          <Cta label="Match with them" note="Drop your YouTube Recap" />
        </Frame>
      ),
      { ...OG_SIZE, fonts: await fonts() },
    );
  }
  return new ImageResponse(
    (
      <Frame right={d.vs ? "YOUTUBE MATCH" : "RECAP TWIN FOUND"}>
        <div style={{ display: "flex", flex: 1 }} />
        <div style={{ display: "flex", alignItems: "flex-end", gap: 44 }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <div style={{ display: "flex", fontSize: 240, fontWeight: 700, lineHeight: 0.8, letterSpacing: -12 }}>{String(d.score)}</div>
            <div style={{ display: "flex", fontSize: 110, fontWeight: 700, color: RED, lineHeight: 0.8 }}>%</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", paddingBottom: 6, maxWidth: 560 }}>
            <div style={{ display: "flex", fontSize: 46, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5 }}>
              {d.vs ? "YouTube match" : `${d.name ?? "This fan"} found their Recap Twin`}
            </div>
            {d.shared.length > 0 && (
              <div style={{ display: "flex", fontSize: 26, color: "#A1A6B0", marginTop: 14, fontWeight: 500 }}>{`Both watch ${d.shared.slice(0, 3).join(", ")}`.slice(0, 80)}</div>
            )}
          </div>
        </div>
        <Cta label="How much do you match?" note="Drop your YouTube Recap" />
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

export async function ogMatch(name: string | null) {
  return new ImageResponse(
    (
      <Frame right="YOU'VE BEEN CHALLENGED">
        <div style={{ display: "flex", flex: 1 }} />
        <Words text={`How much does your YouTube match ${name ?? "mine"}?`} accent={name ?? "mine"} size={84} />
        <Cta label="See our match %" note="Drop your Recap · no login" />
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

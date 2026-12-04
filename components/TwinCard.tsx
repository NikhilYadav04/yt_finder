import type { Ref } from "react";
import { countryFlag, distanceLabel, matchLabel, placeLabel, type Badge } from "@/lib/recap";

export type CardFormat = "post" | "story";
export const CARD_SIZE: Record<CardFormat, { w: number; h: number }> = {
  post: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
};

export interface CardData {
  mode: "twin" | "solo" | "vs";
  score: number | null;
  me: { name: string; country: string | null; city?: string | null };
  other: { name: string; country: string | null; city?: string | null } | null;
  distanceKm?: number | null;
  shared: string[];
  items: { name: string; badge: Badge; avatar?: string | null }[];
  topFan: { name: string; fans: number | null } | null;
  title: string | null;
}

const RED = "#F0444E";

function Pill({ name, avatar, badge }: { name: string; avatar?: string | null; badge?: Badge }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: avatar ? "10px 26px 10px 10px" : "14px 28px", borderRadius: 999, background: "rgba(255,255,255,0.07)", border: "2px solid rgba(255,255,255,0.12)", fontSize: 34, fontWeight: 600, maxWidth: 900 }}>
      {avatar && (
        // eslint-disable-next-line @next/next/no-img-element -- exported via html-to-image
        <img src={`/_next/image?url=${encodeURIComponent(avatar)}&w=128&q=75`} alt="" width={52} height={52} style={{ borderRadius: 999 }} />
      )}
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
      {badge && <span style={{ color: RED, fontSize: 26, fontWeight: 800, letterSpacing: 1 }}>{badge === "top-fan" ? "★ TOP FAN" : "★ EARLY SUB"}</span>}
    </span>
  );
}

function Person({ label, country, city, align }: { label: string; country: string | null; city?: string | null; align: "left" | "right" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : "flex-end", minWidth: 0, flex: 1 }}>
      <span style={{ fontSize: 88, lineHeight: 1 }}>{countryFlag(country)}</span>
      <span style={{ marginTop: 18, fontSize: 46, fontWeight: 800, letterSpacing: -1, maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
      <span style={{ marginTop: 6, fontSize: 28, color: "#A1A6B0", maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: align }}>{country || city ? placeLabel({ country, city }) : " "}</span>
    </div>
  );
}

/** The 1080px share image. Rendered scaled on screen and exported as PNG. */
export default function TwinCard({ data, format, host, ref }: { data: CardData; format: CardFormat; host: string; ref?: Ref<HTMLDivElement> }) {
  const { w, h } = CARD_SIZE[format];
  const story = format === "story";
  const eyebrow = data.mode === "vs" ? "OUR YOUTUBE MATCH" : data.mode === "twin" ? "MY YOUTUBE RECAP TWIN" : "MY YOUTUBE RECAP 2026";
  const list = data.mode === "solo" ? data.items.map((i) => i.name) : data.shared;
  const byName = new Map(data.items.map((i) => [i.name, i]));
  const shown = list.slice(0, story ? 7 : 4);

  return (
    <div
      ref={ref}
      style={{
        width: w,
        height: h,
        background: `radial-gradient(900px 700px at 85% -10%, rgba(240,68,78,0.38), transparent 60%), radial-gradient(800px 600px at -10% 110%, rgba(240,68,78,0.18), transparent 60%), #0B0C0F`,
        color: "#F4F5F7",
        fontFamily: "var(--font-geist-sans), Inter, system-ui, sans-serif",
        padding: story ? "120px 84px 100px" : "84px 84px 72px",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 14, fontSize: 28, fontWeight: 800, letterSpacing: 5, color: RED }}>
          <span style={{ width: 18, height: 18, borderRadius: 5, background: RED }} />
          {eyebrow}
        </span>
      </div>
      {data.title && <div style={{ marginTop: 18, fontSize: 32, color: "#A1A6B0", fontWeight: 500 }}>My {data.title}</div>}

      {data.mode !== "solo" && data.score !== null ? (
        <>
          <div style={{ marginTop: story ? 120 : 40, display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontSize: story ? 330 : 230, fontWeight: 800, letterSpacing: -16, lineHeight: 0.85, color: "#fff" }}>{data.score}</span>
            <span style={{ fontSize: 120, fontWeight: 800, color: RED, lineHeight: 0.85 }}>%</span>
          </div>
          <div style={{ marginTop: 26, fontSize: 46, fontWeight: 700, letterSpacing: -1 }}>{matchLabel(data.score)}</div>
          <div style={{ marginTop: story ? 90 : 40, display: "flex", alignItems: "center", gap: 24 }}>
            <Person label={data.me.name} country={data.me.country} city={data.me.city} align="left" />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <span style={{ fontSize: 64, fontWeight: 300, color: RED, lineHeight: 1 }}>×</span>
              {distanceLabel(data.distanceKm, data.me, data.other ?? undefined) && (
                <span style={{ fontSize: 24, fontWeight: 700, color: "#F4F5F7", background: "rgba(240,68,78,0.18)", border: "2px solid rgba(240,68,78,0.5)", borderRadius: 999, padding: "6px 16px", whiteSpace: "nowrap" }}>
                  {distanceLabel(data.distanceKm, data.me, data.other ?? undefined)}
                </span>
              )}
            </div>
            <Person label={data.other?.name ?? "?"} country={data.other?.country ?? null} city={data.other?.city} align="right" />
          </div>
        </>
      ) : (
        <>
          <div style={{ marginTop: story ? 120 : 70, fontSize: story ? 120 : 104, fontWeight: 800, letterSpacing: -5, lineHeight: 0.95 }}>
            Looking for
            <br />
            <span style={{ color: RED }}>my Recap Twin.</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 38, color: "#A1A6B0", fontWeight: 500 }}>Is your YouTube year the same as mine?</div>
        </>
      )}

      <div style={{ marginTop: story ? 90 : 40 }}>
        <div style={{ fontSize: 26, letterSpacing: 4, fontWeight: 700, color: "#A1A6B0" }}>
          {data.mode === "solo" ? "MY RECAP" : shown.length ? "WE BOTH WATCH" : "NOTHING IN COMMON (YET)"}
        </div>
        <div style={{ marginTop: 22, display: "flex", flexWrap: "wrap", gap: 16 }}>
          {shown.map((n) => (
            <Pill key={n} name={n} avatar={byName.get(n)?.avatar} badge={byName.get(n)?.badge} />
          ))}
          {list.length > shown.length && <Pill name={`+${list.length - shown.length} more`} />}
        </div>
      </div>

      <div style={{ flex: 1 }} />
      {data.topFan && (
        <div style={{ marginBottom: 34, fontSize: 32, fontWeight: 600, color: "#F4F5F7" }}>
          <span style={{ color: RED }}>★</span> Top Fan of {data.topFan.name}
          {data.topFan.fans ? <span style={{ color: "#A1A6B0", fontWeight: 500 }}> · {data.topFan.fans.toLocaleString("en-US")} more here</span> : null}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2px solid rgba(255,255,255,0.12)", paddingTop: 30 }}>
        <span style={{ fontSize: 34, fontWeight: 800 }}>{host || "recaptwin"}</span>
        <span style={{ fontSize: 30, fontWeight: 700, background: RED, color: "#fff", padding: "14px 26px", borderRadius: 14 }}>Find your twin →</span>
      </div>
    </div>
  );
}

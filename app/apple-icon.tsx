import { ImageResponse } from "next/og";

// Home-screen icon (iOS): same mark as app/icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0B0C0F", position: "relative" }}>
        <div style={{ position: "absolute", left: 31, top: 37, width: 73, height: 73, borderRadius: 999, background: "#F0444E" }} />
        <div style={{ position: "absolute", left: 79, top: 73, width: 68, height: 68, borderRadius: 999, border: "14px solid #F4F5F7" }} />
      </div>
    ),
    size,
  );
}

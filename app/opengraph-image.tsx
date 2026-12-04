import { ogHome, OG_SIZE } from "@/lib/og";

export const alt = "Recap Twin: who watched exactly what you watched?";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogHome();
}

import { connection } from "next/server";
import { ogTwin, OG_SIZE } from "@/lib/og";
import { loadResult } from "@/lib/recapServer";

export const alt = "YouTube Recap Twin";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const r = await loadResult(id).catch(() => null);
  if (!r) return ogTwin(null);
  return ogTwin({ score: r.twin?.score ?? null, name: r.recap.nickname, shared: r.twin?.shared ?? [], vs: false });
}

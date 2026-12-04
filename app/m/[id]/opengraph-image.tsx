import { connection } from "next/server";
import { ogMatch, OG_SIZE } from "@/lib/og";
import { getRecap } from "@/lib/recapServer";

export const alt = "How much does your YouTube match mine?";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const r = await getRecap(id);
  return ogMatch(r?.nickname ?? null);
}

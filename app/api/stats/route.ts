import { NextResponse } from "next/server";
import { siteStats } from "@/lib/recapServer";

export async function GET() {
  const site = await siteStats();
  if (!site) return NextResponse.json({ enabled: false });
  return NextResponse.json({ enabled: true, site }, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" } });
}

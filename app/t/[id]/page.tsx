import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ResultView from "@/components/ResultView";
import { loadResult } from "@/lib/recapServer";

export const metadata: Metadata = {
  title: "My YouTube Recap Twin",
  description: "Someone out there had the same YouTube year. See the match, then find your own Recap Twin.",
  robots: { index: false },
};

async function View({ params, searchParams }: PageProps<"/t/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const vs = typeof sp.vs === "string" ? sp.vs : null;
  const result = await loadResult(id, vs);
  if (!result) notFound();
  return <ResultView result={result} isNew={sp.new === "1"} />;
}

export default function TwinPage(props: PageProps<"/t/[id]">) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<div className="min-h-[70vh] flex-1" />}>
        <View {...props} />
      </Suspense>
      <SiteFooter />
    </>
  );
}

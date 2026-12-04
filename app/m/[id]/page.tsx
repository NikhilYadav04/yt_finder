import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import RecapFlow from "@/components/RecapFlow";
import { getRecap } from "@/lib/recapServer";
import { displayName } from "@/lib/recap";

export const metadata: Metadata = {
  title: "How much does your YouTube match mine?",
  description: "Drop your YouTube Recap and see our match %. Free, no login.",
  robots: { index: false },
};

async function View({ params }: { params: PageProps<"/m/[id]">["params"] }) {
  const { id } = await params;
  const r = await getRecap(id);
  if (!r) notFound();
  const name = displayName(r);
  const teaser = r.names.slice(0, 4);
  return (
    <main className="mx-auto grid w-full max-w-[1120px] flex-1 gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
          You&rsquo;ve been challenged
        </p>
        <h1 className="mt-5 text-[40px] font-extrabold leading-[1] tracking-[-0.04em] sm:text-[56px]">
          How much does your YouTube match <span className="text-accent">{name}</span>&rsquo;s?
        </h1>
        <p className="mt-5 text-[17px] text-muted">Drop your Recap screenshot and see your match %. Then find your own Recap Twin.</p>
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{name}&rsquo;s Recap has</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {teaser.map((t, i) => (
              <li key={t} className="rounded-full border border-line-strong bg-elevated px-3 py-1 text-[14px] font-medium">
                {r.badges[i] && <span className="text-accent">★ </span>}
                {t}
              </li>
            ))}
            {r.names.length > teaser.length && <li className="rounded-full px-3 py-1 text-[14px] text-muted">+{r.names.length - teaser.length} hidden until you match</li>}
          </ul>
        </div>
      </div>
      <div className="lg:pt-10">
        <RecapFlow compareWith={{ id: r.id, name }} />
      </div>
    </main>
  );
}

export default function MatchPage({ params }: PageProps<"/m/[id]">) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<div className="min-h-[70vh] flex-1" />}>
        <View params={params} />
      </Suspense>
      <SiteFooter />
    </>
  );
}

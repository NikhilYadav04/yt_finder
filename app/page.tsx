import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import RecapFlow from "@/components/RecapFlow";
import SampleCard from "@/components/SampleCard";
import { HeroCounter, Trending } from "@/components/LiveCounter";
import { SponsorBanner } from "@/components/Monetize";

const STEPS = [
  { n: "1", t: "Screenshot your Recap", d: "YouTube app → You → Your Recap, or youtube.com/recap. Grab the Top Fan and Top Interests cards." },
  { n: "2", t: "Drop it here", d: "We read the names on your phone. Nothing is uploaded. Fix anything we misread." },
  { n: "3", t: "Meet your twin", d: "The person whose YouTube year overlaps yours the most, plus how many of your creators' other Top Fans are here." },
];

const FAQ = [
  {
    q: "Is my screenshot uploaded?",
    a: "No. The text is read inside your browser. Only the list of creators and topics you confirm is saved, so other people can match with you.",
  },
  {
    q: "Do I need to log in to YouTube?",
    a: "No login, ever. We never touch your Google or YouTube account.",
  },
  {
    q: "How is the match % worked out?",
    a: "We compare your Recap with everyone else's. Shared creators, topics, artists and podcasts count, and a shared Top Fan badge counts triple.",
  },
  {
    q: "My twin hasn't shown up yet",
    a: "Your twin updates live as more people join. Bookmark your result page or share your match link and check back later.",
  },
  {
    q: "Is this made by YouTube?",
    a: "No. It's an independent fan project and not affiliated with YouTube or Google.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto grid max-w-[1120px] items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_1fr] lg:pt-12">
          <div>
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
              YouTube Recap 2026 · free · no login
            </p>
            <h1 className="animate-rise mt-5 text-[44px] font-extrabold leading-[0.98] tracking-[-0.045em] [animation-delay:60ms] sm:text-[64px]">
              Somewhere out there, someone watched <span className="text-accent">exactly</span> what you watched.
            </h1>
            <p className="animate-rise mt-5 max-w-[540px] text-[17px] leading-relaxed text-muted [animation-delay:120ms]">
              Drop your YouTube Recap. We&rsquo;ll find your <strong className="text-fg">Recap Twin</strong> and show you how many of your
              creator&rsquo;s other Top Fans are here.
            </p>
            <div className="animate-rise mt-7 [animation-delay:180ms]">
              <RecapFlow />
            </div>
            <div className="mt-6 space-y-4">
              <HeroCounter />
              <Trending />
            </div>
          </div>
          <div className="hidden lg:block">
            <SampleCard />
          </div>
        </section>

        <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
          <SponsorBanner />
        </div>

        <section className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8" aria-labelledby="how">
          <h2 id="how" className="text-2xl font-extrabold tracking-tight">Takes 20 seconds</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-2xl border border-line bg-surface p-5">
                <span className="grid size-8 place-items-center rounded-lg bg-accent text-sm font-extrabold text-white">{s.n}</span>
                <p className="mt-4 font-semibold">{s.t}</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-[760px] px-5 pb-20 sm:px-8" aria-labelledby="faq">
          <h2 id="faq" className="text-2xl font-extrabold tracking-tight">Questions</h2>
          <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4 [&_summary]:cursor-pointer">
                <summary className="flex items-center justify-between font-medium marker:content-none">
                  {f.q}
                  <span className="text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

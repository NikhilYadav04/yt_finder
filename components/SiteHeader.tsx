import Link from "next/link";
import { CounterPill } from "./LiveCounter";
import { SupportButton } from "./Monetize";

export function Wordmark() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 text-[17px] font-extrabold tracking-tight text-fg">
      <span aria-hidden className="relative inline-flex size-4">
        <span className="absolute left-0 top-0 size-3 rounded-full bg-accent" />
        <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-fg" />
      </span>
      Recap Twin
    </Link>
  );
}

export default function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3 px-5 py-5 sm:px-8">
      <Wordmark />
      <div className="flex items-center gap-2.5">
        <CounterPill />
        <SupportButton compact />
      </div>
    </header>
  );
}

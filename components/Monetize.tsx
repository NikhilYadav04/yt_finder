// Sponsor banner + Buy Me a Coffee. Both are configured with env vars, so a
// sponsor can be swapped in on Vercel without touching code.
import { Coffee } from "lucide-react";

const SPONSOR = {
  name: process.env.NEXT_PUBLIC_SPONSOR_NAME,
  url: process.env.NEXT_PUBLIC_SPONSOR_URL,
  text: process.env.NEXT_PUBLIC_SPONSOR_TEXT,
  img: process.env.NEXT_PUBLIC_SPONSOR_IMG,
};
const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const BMC = process.env.NEXT_PUBLIC_BMC_URL;

export function SponsorBanner({ className = "" }: { className?: string }) {
  if (SPONSOR.name && SPONSOR.url) {
    return (
      <a
        href={SPONSOR.url}
        target="_blank"
        rel="sponsored noopener"
        className={`group flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition-colors hover:border-fg/25 ${className}`}
      >
        {SPONSOR.img && (
          // eslint-disable-next-line @next/next/no-img-element -- sponsor logo from env
          <img src={SPONSOR.img} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
        )}
        <span className="min-w-0 flex-1 text-[14px] leading-snug">
          <span className="font-semibold">{SPONSOR.name}</span>
          {SPONSOR.text && <span className="text-muted"> · {SPONSOR.text}</span>}
        </span>
        <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] uppercase tracking-wider text-muted">Sponsor</span>
      </a>
    );
  }
  if (!CONTACT) return null;
  return (
    <a
      href={`mailto:${CONTACT}?subject=${encodeURIComponent("Sponsoring Recap Twin")}`}
      className={`flex items-center justify-between gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-[14px] text-muted transition-colors hover:border-fg/25 hover:text-fg ${className}`}
    >
      <span>
        <span className="font-semibold text-fg">Your brand here.</span> Reach thousands of YouTube fans during Recap season.
      </span>
      <span className="shrink-0 font-medium">Sponsor →</span>
    </a>
  );
}

export function SupportButton({ compact }: { compact?: boolean }) {
  if (!BMC) return null;
  return (
    <a
      href={BMC}
      target="_blank"
      rel="noopener"
      className={`inline-flex items-center gap-2 rounded-full bg-[#FFDD00] font-semibold text-black transition-transform hover:scale-[1.03] ${compact ? "px-3 py-1.5 text-[13px]" : "px-5 py-2.5 text-[15px]"}`}
    >
      <Coffee className="size-4" aria-hidden />
      {compact ? "Support" : "Buy me a coffee"}
    </a>
  );
}

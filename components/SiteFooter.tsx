import { SupportButton } from "./Monetize";

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted">Made for Recap season by one fan. If it made you smile:</p>
          <SupportButton />
        </div>
        <div className="grid gap-3 text-[13px] leading-relaxed text-muted sm:grid-cols-2 sm:gap-10">
          <p>
            Recap Twin is an independent fan project. It is not affiliated with, endorsed by or connected to YouTube or
            Google. Top Fan badges are self-reported from your Recap.
          </p>
          <p>
            No login and no access to your YouTube account. Screenshots are read inside your browser and never uploaded.
            We keep only the items you confirm, your optional nickname and handle, and your country, so others can match
            with you. You can delete your entry any time from your result page.
          </p>
        </div>
      </div>
    </footer>
  );
}

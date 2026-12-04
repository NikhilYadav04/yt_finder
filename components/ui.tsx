import { AlertCircle } from "lucide-react";

export const inputCls = (error?: string) =>
  `h-11 w-full rounded-[9px] border bg-elevated px-3.5 text-[15px] text-fg outline-none transition-colors placeholder:text-muted/50 focus:border-fg/40 ${
    error ? "border-accent/80" : "border-line"
  }`;

export function Field({
  id,
  label,
  optional,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline gap-2 text-sm font-medium text-fg">
        {label}
        {optional && <span className="text-xs font-normal text-muted">Optional</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-[13px] text-accent-strong">
      <AlertCircle className="size-3.5 shrink-0" aria-hidden />
      {error}
    </p>
  );
}

export function Group({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5">
        <h2 className="text-base font-semibold">{title}</h2>
        {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
      </div>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}

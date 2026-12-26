import Link from "next/link";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ compact = false, href = "/" }) {
  return (
    <Link href={href} className="flex min-w-0 items-center gap-2" aria-label="Welth home">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground">
        <Layers className="h-5 w-5" />
      </span>
      {!compact && <span className="truncate text-title-lg">Welth</span>}
    </Link>
  );
}

const TONES = {
  amber: "bg-amber-soft text-gold",
  positive: "bg-positive-soft text-positive",
  negative: "bg-negative-soft text-negative",
  warning: "bg-warning-soft text-warning",
  neutral: "bg-elevated text-muted-foreground",
};

export function IconTile({ icon: Icon, tone = "amber", className }) {
  return (
    <span className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded", TONES[tone], className)}>
      <Icon className="h-4 w-4" />
    </span>
  );
}

export function Pill({ tone = "neutral", className, children }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-label-md", TONES[tone], className)}>
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, children, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-4 py-8 text-center", className)}>
      {Icon && <IconTile icon={Icon} tone="neutral" />}
      <p className="text-title-md">{title}</p>
      {children && <div className="max-w-sm text-body-md text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Field({ label, error, children, className }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-label-md text-muted-foreground">{label}</span>
      {children}
      {error && <span role="alert" className="text-body-sm text-negative">{error}</span>}
    </label>
  );
}


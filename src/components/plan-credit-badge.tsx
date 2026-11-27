import Link from "next/link";
import type { PlanTier } from "@/lib/db/types";

export function PlanCreditBadge({
  planBadge,
  planTier,
  credits,
}: {
  planBadge: string;
  planTier: PlanTier;
  credits: number;
}) {
  const lowCredits = credits <= 5;
  return (
    <Link
      href="/settings#membresia"
      title="Ver plan, límites y créditos en Ajustes"
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition ${
        lowCredits
          ? "border-primary/55 bg-primary/12 text-accent-ink hover:bg-primary/20"
          : "border-control bg-surface-muted/70 text-heading hover:bg-surface-muted"
      }`}
    >
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide ${
          planTier === "demo"
            ? "bg-primary/20 text-heading"
            : "bg-heading text-background"
        }`}
      >
        {planBadge}
      </span>
      <span className="tabular-nums">
        {credits} {credits === 1 ? "crédito" : "créditos"}
      </span>
    </Link>
  );
}

import type { EvidenceKind } from "@/components/ui/evidence-badge";

export function ReportBars({
  rows,
  max = 100,
  evidence = "measured",
}: {
  rows: { label: string; value: number | null; detail: string }[];
  max?: number;
  evidence?: EvidenceKind;
}) {
  const fillStyle = (pctWidth: number) => {
    const width = `${pctWidth}%`;
    if (evidence === "estimated") {
      return {
        width,
        backgroundImage:
          "repeating-linear-gradient(45deg, var(--primary) 0px, var(--primary) 4px, color-mix(in srgb, var(--primary) 30%, transparent) 4px, color-mix(in srgb, var(--primary) 30%, transparent) 8px)",
      };
    }
    if (evidence === "modeled") {
      return {
        width,
        backgroundColor: "color-mix(in srgb, var(--primary) 28%, transparent)",
      };
    }
    return { width };
  };

  return (
    <ul className="space-y-4">
      {rows.map((row) => {
        const pctWidth = Math.max(0, Math.min(1, (row.value ?? 0) / max)) * 100;
        return (
          <li key={row.label} className="space-y-1 text-sm">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 break-words">{row.label}</span>
              <span className="shrink-0 tabular-nums text-muted">
                {row.detail}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-2 overflow-hidden rounded-full bg-foreground/10"
            >
              <div
                className={`h-full rounded-full ${
                  evidence === "modeled"
                    ? "border border-dashed border-primary"
                    : evidence === "estimated"
                      ? ""
                      : "bg-primary"
                }`}
                style={fillStyle(pctWidth)}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

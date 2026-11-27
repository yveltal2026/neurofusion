import { useId } from "react";

const LABEL = {
  measured: "Medido",
  estimated: "Estimado",
  modeled: "Modelado",
} as const;

const DESCRIPTION = {
  measured: "Datos reales recolectados de participantes",
  estimated: "Predicción generada con inteligencia artificial",
  modeled: "Evaluación técnica basada en reglas sobre URL o HTML",
} as const;

export type EvidenceKind = keyof typeof LABEL;

function StampGlyph({ kind }: { kind: EvidenceKind }) {
  const gradId = useId();

  if (kind === "measured") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0">
        <circle cx="12" cy="12" r="7" fill="currentColor" />
      </svg>
    );
  }

  if (kind === "estimated") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0">
        <defs>
          <radialGradient id={gradId}>
            <stop offset="0" stopColor="var(--aesteros-ambar, #FFB000)" />
            <stop offset="0.45" stopColor="var(--aesteros-ambar, #FFB000)" />
            <stop offset="1" stopColor="var(--aesteros-ambar, #FFB000)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="10" fill={`url(#${gradId})`} />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0">
      <circle
        cx="12"
        cy="12"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeDasharray="3.2 2.4"
      />
    </svg>
  );
}

export function EvidenceBadge({ kind }: { kind: EvidenceKind }) {
  return (
    <span
      title={DESCRIPTION[kind]}
      className={`animate-stamp inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold text-heading ${
        kind === "estimated"
          ? "border-primary/45 bg-primary/10"
          : "border-border bg-surface-muted"
      }`}
    >
      <StampGlyph kind={kind} />
      <span>{LABEL[kind]}</span>
      <span className="sr-only"> — {DESCRIPTION[kind]}</span>
    </span>
  );
}

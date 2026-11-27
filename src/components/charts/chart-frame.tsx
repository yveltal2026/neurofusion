"use client";

import { useCallback, useId, useRef, type ReactNode } from "react";
import { Icon } from "@/components/brand/icon";
import { EvidenceBadge, type EvidenceKind } from "@/components/ui/evidence-badge";

/**
 * Paleta categórica Aesteros para series de gráficas (derivada de --chart-1..6).
 * Serie A siempre va en tinta primaria, Serie B en ámbar Aesteros.
 */
export const AESTEROS_SERIES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
] as const;

export const AESTEROS_CATEGORICAL_HEX = [
  "#14110c",
  "#ffb000",
  "#ff6a00",
  "#5c564b",
  "#d64b00",
  "#b59a6a",
] as const;

/**
 * Patrones SVG compartidos para la regla «la forma dice la evidencia»:
 * - Medido: relleno sólido (`fill="var(--chart-1)"` o `"var(--chart-2)"`).
 * - Estimado: trama diagonal (`url(#aesteros-pattern-estimated)` / `-amber`).
 * - Modelado: relleno tenue + contorno discontinuo (`strokeDasharray="4 3"` + `url(#aesteros-pattern-modeled)`).
 */
export function AesterosChartPatterns({ idPrefix = "aesteros" }: { idPrefix?: string }) {
  const uid = useId().replace(/:/g, "");
  const pfx = `${idPrefix}-${uid}`;
  return (
    <defs data-pattern-prefix={pfx}>
      <pattern
        id="aesteros-pattern-estimated"
        width="8"
        height="8"
        patternTransform="rotate(45 0 0)"
        patternUnits="userSpaceOnUse"
      >
        <rect width="8" height="8" fill="var(--chart-1)" fillOpacity="0.18" />
        <line x1="0" y1="0" x2="0" y2="8" stroke="var(--chart-1)" strokeWidth="3" />
      </pattern>
      <pattern
        id="aesteros-pattern-estimated-amber"
        width="8"
        height="8"
        patternTransform="rotate(45 0 0)"
        patternUnits="userSpaceOnUse"
      >
        <rect width="8" height="8" fill="var(--chart-2)" fillOpacity="0.22" />
        <line x1="0" y1="0" x2="0" y2="8" stroke="var(--chart-2)" strokeWidth="3" />
      </pattern>
      <pattern
        id="aesteros-pattern-modeled"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <rect width="6" height="6" fill="var(--chart-2)" fillOpacity="0.14" />
        <circle cx="3" cy="3" r="1" fill="var(--chart-2)" fillOpacity="0.55" />
      </pattern>
      <pattern
        id="aesteros-pattern-modeled-ink"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <rect width="6" height="6" fill="var(--chart-1)" fillOpacity="0.1" />
        <circle cx="3" cy="3" r="1" fill="var(--chart-1)" fillOpacity="0.45" />
      </pattern>
    </defs>
  );
}

interface ChartFrameProps {
  title: string;
  evidence: EvidenceKind;
  subtitle?: string;
  sampleLabel?: string;
  method?: string;
  exportFilename?: string;
  children: ReactNode;
}

/**
 * Contenedor estándar de gráficas Aesteros con franja de lectura honesta (§08):
 * título editorial, cuerpo gráfico y franja inferior con sello de evidencia, n, método y exportación SVG.
 */
export function ChartFrame({
  title,
  evidence,
  subtitle,
  sampleLabel,
  method,
  exportFilename,
  children,
}: ChartFrameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  const exportSvg = useCallback(() => {
    const svg = wrapRef.current?.querySelector("svg.recharts-surface") ?? wrapRef.current?.querySelector("svg");
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportFilename ?? title.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [exportFilename, title]);

  return (
    <figure className="rounded-xl border border-border bg-surface p-4 shadow-2xs">
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-heading">{title}</span>
        {subtitle ? <span className="text-xs text-muted">{subtitle}</span> : null}
      </figcaption>
      <div ref={wrapRef} className="w-full">
        {children}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-[11px] text-muted">
        <div className="flex flex-wrap items-center gap-2">
          <EvidenceBadge kind={evidence} />
          {sampleLabel ? <span className="font-medium text-heading tabular-nums">{sampleLabel}</span> : null}
          {method ? <span>· {method}</span> : null}
        </div>
        <button
          type="button"
          onClick={exportSvg}
          title="Exportar gráfica en SVG"
          aria-label={`Exportar ${title} en SVG`}
          className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted transition hover:border-foreground/30 hover:text-heading print:hidden"
        >
          <Icon name="descargar" className="size-3" ink="tinta" />
          <span>SVG</span>
        </button>
      </div>
    </figure>
  );
}

import Link from "next/link";
import { Icon } from "@/components/brand/icon";
import { StudyHeader } from "@/components/study-header";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatStrip } from "@/components/ui/stat-strip";
import { StatusBadge } from "@/components/ui/status-badge";
import { computeWebEyetrackingAggregate, type HeatmapCell } from "../engine/metrics";
import type { LoadedWebEyetrackingData } from "../results/load";

const GRID_COLS = 24;
const GRID_ROWS = 32;

function StepHeatmapGrid({ cells }: { cells: HeatmapCell[] }) {
  const byKey = new Map(cells.map((c) => [`${c.gx}:${c.gy}`, c.weight]));
  const hasData = cells.length > 0;

  return (
    <div className="space-y-2">
      <div
        className="relative grid overflow-hidden rounded-lg border border-border bg-surface-muted/40"
        style={{
          gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))`,
          aspectRatio: `${GRID_COLS} / ${GRID_ROWS}`,
          maxHeight: "340px",
        }}
        role="img"
        aria-label={
          hasData
            ? "Mapa de calor normalizado del documento completo compensando scroll vertical"
            : "Sin muestras de mirada para este paso"
        }
      >
        {Array.from({ length: GRID_ROWS * GRID_COLS }, (_, idx) => {
          const gx = idx % GRID_COLS;
          const gy = Math.floor(idx / GRID_COLS);
          const w = byKey.get(`${gx}:${gy}`) ?? 0;
          const alpha = w > 0 ? Math.max(0.15, Math.min(0.88, w)) : 0;
          return (
            <div
              key={idx}
              style={{
                backgroundColor:
                  w > 0.65
                    ? `rgba(220, 38, 38, ${alpha})`
                    : w > 0.3
                      ? `rgba(245, 158, 11, ${alpha})`
                      : w > 0
                        ? `rgba(250, 204, 21, ${alpha})`
                        : undefined,
              }}
            />
          );
        })}
        {!hasData ? (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted">
            Sin muestras de mirada registradas en este paso
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Parte superior del documento</span>
        <span>Parte inferior (con scroll)</span>
      </div>
    </div>
  );
}

export function WebEyetrackingAnalysisView({
  data,
  includeInvalid,
}: {
  data: LoadedWebEyetrackingData;
  includeInvalid: boolean;
}) {
  const { study, config, projectName, sessions } = data;

  const active = sessions.filter(
    (s) => !s.session.excluded && s.session.status === "completed",
  );
  const usable = includeInvalid
    ? active
    : active.filter((s) => s.isValidCalibration);

  const aggregate = computeWebEyetrackingAggregate(
    usable.map((u) => ({ stepEvents: u.stepEvents, samples: u.samples })),
    config.steps.map((s) => s.id),
    GRID_COLS,
    GRID_ROWS,
  );

  const totalGaze = aggregate.steps.reduce((sum, s) => sum + s.gazeCount, 0);
  const totalClicks = aggregate.steps.reduce((sum, s) => sum + s.clickCount, 0);
  const avgCompletion =
    aggregate.steps.length > 0
      ? Math.round(
          (aggregate.steps.reduce((sum, s) => sum + s.completionRate, 0) /
            aggregate.steps.length) *
            100,
        )
      : 0;

  return (
    <div className="space-y-6">
      <StudyHeader
        study={study}
        projectName={projectName}
        subtitle="Métricas por paso y mapas de calor normalizados"
        actions={
          sessions.length > 0 ? (
            <a
              href={`/api/studies/${study.id}/export/web_eyetracking`}
              className={buttonClass("secondary", "", "sm")}
            >
              <Icon name="download" className="size-4" />
              Exportar CSV
            </a>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          Base del análisis: <strong className="text-foreground">{usable.length}</strong>{" "}
          sesiones incluidas ({active.length} completadas).
        </p>
        <Link
          href={
            includeInvalid
              ? `/studies/${study.id}/analysis`
              : `/studies/${study.id}/analysis?invalid=1`
          }
          className="text-heading underline underline-offset-4"
        >
          {includeInvalid
            ? "Excluir sesiones sin calibración válida"
            : "Incluir también sesiones sin calibración válida"}
        </Link>
      </div>

      <StatStrip
        items={[
          { icon: "user", label: "Sesiones analizadas", value: usable.length },
          { icon: "check", label: "Completitud media", value: `${avgCompletion} %` },
          { icon: "eye", label: "Muestras de mirada", value: totalGaze },
          { icon: "target", label: "Clics registrados", value: totalClicks },
        ]}
      />

      {usable.length === 0 ? (
        <EmptyState
          icon="eye"
          title="Sin sesiones válidas para analizar"
          action={
            <Link href={`/studies/${study.id}/data`} className={buttonClass("secondary")}>
              Revisar sesiones en Datos
            </Link>
          }
        >
          {active.length > 0
            ? "Hay sesiones completadas, pero ninguna pasó la validación de calibración. Puedes revisarlas en Datos o activar la opción de incluirlas arriba."
            : "Aún no hay sesiones completadas. Comparte la liga del estudio para comenzar a recopilar datos."}
        </EmptyState>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Rendimiento por paso</h2>
            <div className="overflow-x-auto rounded-lg border border-border bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/50 text-xs font-semibold text-muted">
                  <tr>
                    <th className="px-3 py-2.5">Paso</th>
                    <th className="px-3 py-2.5">Intentos</th>
                    <th className="px-3 py-2.5">Completados</th>
                    <th className="px-3 py-2.5">Tasa de éxito</th>
                    <th className="px-3 py-2.5">Tiempo medio</th>
                    <th className="px-3 py-2.5">Miradas</th>
                    <th className="px-3 py-2.5">Clics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {config.steps.map((step, i) => {
                    const metric = aggregate.steps.find((m) => m.stepId === step.id);
                    const rate = metric ? Math.round(metric.completionRate * 100) : 0;
                    return (
                      <tr key={step.id}>
                        <td className="px-3 py-3">
                          <p className="font-medium text-heading">
                            {i + 1}. {step.title}
                          </p>
                          <p className="text-xs text-muted">{step.instruction}</p>
                        </td>
                        <td className="px-3 py-3 tabular-nums">{metric?.attempts ?? 0}</td>
                        <td className="px-3 py-3 tabular-nums">{metric?.completions ?? 0}</td>
                        <td className="px-3 py-3 tabular-nums">
                          <StatusBadge tone={rate >= 70 ? "success" : "warning"}>
                            {rate} %
                          </StatusBadge>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                          {metric?.meanDurationMs != null
                            ? `${(metric.meanDurationMs / 1000).toFixed(1)} s`
                            : "sin dato"}
                        </td>
                        <td className="px-3 py-3 tabular-nums">{metric?.gazeCount ?? 0}</td>
                        <td className="px-3 py-3 tabular-nums">{metric?.clickCount ?? 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold">Mapas de atención por paso</h2>
              <p className="text-sm text-muted">
                Coordenadas normalizadas al documento completo [0..1] compensando desplazamiento vertical (scrollY) y tamaño de ventana.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {config.steps.map((step, i) => {
                const cells = aggregate.heatmapsByStep[step.id] ?? [];
                const metric = aggregate.steps.find((m) => m.stepId === step.id);
                return (
                  <Card key={step.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-heading">
                          {i + 1}. {step.title}
                        </h3>
                        <p className="text-xs text-muted">{step.instruction}</p>
                      </div>
                      <span className="shrink-0 text-xs text-muted tabular-nums">
                        {metric?.gazeCount ?? 0} miradas
                      </span>
                    </div>
                    <StepHeatmapGrid cells={cells} />
                  </Card>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

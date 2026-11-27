import Link from "next/link";
import { setSessionExcluded } from "@/app/(app)/studies/[id]/data/actions";
import { Icon } from "@/components/brand/icon";
import { StudyHeader } from "@/components/study-header";
import { buttonClass } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/ui/confirm-action";
import { EmptyState } from "@/components/ui/empty-state";
import { StatStrip } from "@/components/ui/stat-strip";
import { StatusBadge } from "@/components/ui/status-badge";
import type { LoadedWebEyetrackingData } from "../results/load";

const DEVICE_LABEL: Record<string, string> = {
  desktop: "Escritorio",
  mobile: "Celular",
  tablet: "Tableta",
  unknown: "Desconocido",
};

const STATUS_LABEL: Record<string, string> = {
  completed: "Completada",
  started: "En curso",
  abandoned: "Abandonada",
};

export function WebEyetrackingDataView({ data }: { data: LoadedWebEyetrackingData }) {
  const { study, config, projectName, sessions } = data;

  const completed = sessions.filter((s) => s.session.status === "completed");
  const validCalib = completed.filter((s) => s.isValidCalibration);
  const lowCalib = completed.filter((s) => !s.isValidCalibration);
  const excluded = sessions.filter((s) => s.session.excluded);
  const mobile = completed.filter(
    (s) => s.session.device_type === "mobile" || s.session.device_type === "tablet",
  );

  return (
    <div className="space-y-6">
      <StudyHeader
        study={study}
        projectName={projectName}
        subtitle="Sesiones y calidad de calibración"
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

      <StatStrip
        items={[
          { icon: "check", label: "Completadas", value: completed.length },
          {
            icon: "clock",
            label: "En curso",
            value: sessions.filter((s) => s.session.status === "started").length,
          },
          { icon: "target", label: "Calibración válida", value: validCalib.length },
          {
            icon: "alert",
            label: "Baja calidad o sin calibrar",
            value: lowCalib.length,
            attention: true,
          },
          { icon: "ban", label: "Excluidas", value: excluded.length },
          { icon: "device", label: "Móvil / tableta", value: mobile.length },
        ]}
      />

      {sessions.length === 0 ? (
        <EmptyState
          icon="inbox"
          title="Aún no hay sesiones registradas"
          action={
            <Link href={`/studies/${study.id}`} className={buttonClass("secondary")}>
              <Icon name="link" className="size-5" />
              Ir a la liga del estudio
            </Link>
          }
        >
          Comparte la liga del estudio con tus participantes para empezar a recopilar calibraciones y muestras de mirada.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted/50 text-xs font-semibold text-muted">
              <tr>
                <th className="px-3 py-2.5">Sesión</th>
                <th className="px-3 py-2.5">Estado</th>
                <th className="px-3 py-2.5">Calibración</th>
                <th className="px-3 py-2.5">Pasos</th>
                <th className="px-3 py-2.5">Miradas / Clics</th>
                <th className="hidden px-3 py-2.5 md:table-cell">Dispositivo</th>
                <th className="hidden px-3 py-2.5 md:table-cell">Fecha</th>
                <th className="px-3 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sessions.map((row) => {
                const { session, validation } = row;
                return (
                  <tr
                    key={session.id}
                    className={session.excluded ? "opacity-60" : undefined}
                  >
                    <td className="whitespace-nowrap px-3 py-3 font-display font-semibold tabular-nums text-heading">
                      {session.participant_ref}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge
                        tone={session.status === "completed" ? "success" : "neutral"}
                      >
                        {STATUS_LABEL[session.status] ?? session.status}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {session.excluded ? (
                          <StatusBadge tone="neutral">Excluida</StatusBadge>
                        ) : !validation ? (
                          <StatusBadge tone="warning">Sin calibración</StatusBadge>
                        ) : validation.measurementStatus === "limited" ? (
                          <StatusBadge tone="warning">Precisión limitada</StatusBadge>
                        ) : validation.passed ? (
                          <StatusBadge tone="success">Válida</StatusBadge>
                        ) : (
                          <StatusBadge tone="danger">Baja calidad</StatusBadge>
                        )}
                      </div>
                      {validation ? (
                        <p className="mt-1 text-xs text-muted tabular-nums">
                          {validation.points} pts · {validation.fps.toFixed(0)} FPS
                          {validation.medianErrorDeg != null
                            ? ` · ${validation.medianErrorDeg.toFixed(1)}°`
                            : validation.medianErrorPx != null
                              ? ` · ${validation.medianErrorPx} px`
                              : ""}
                        </p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                      {row.completedSteps} / {config.steps.length}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-muted">
                      {row.gazeCount} · {row.clickCount}
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-3 text-muted md:table-cell">
                      {DEVICE_LABEL[session.device_type] ?? session.device_type}
                      {session.screen_width && session.screen_height
                        ? ` · ${session.screen_width}×${session.screen_height}`
                        : ""}
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-3 text-muted md:table-cell">
                      {new Date(session.started_at).toLocaleString("es-MX", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      {session.excluded ? (
                        <form action={setSessionExcluded}>
                          <input type="hidden" name="studyId" value={study.id} />
                          <input type="hidden" name="sessionId" value={session.id} />
                          <input type="hidden" name="excluded" value="false" />
                          <button
                            type="submit"
                            className="min-h-11 text-xs font-semibold text-heading underline underline-offset-4 hover:text-accent-ink"
                          >
                            Reincorporar
                          </button>
                        </form>
                      ) : (
                        <ConfirmActionDialog
                          triggerLabel="Excluir"
                          triggerVariant="ghost"
                          triggerSize="sm"
                          title="Excluir sesión del análisis"
                          description={`Se excluirá la sesión ${session.participant_ref} de las métricas y mapas agregados. Podrás reincorporarla después.`}
                          confirmLabel="Excluir sesión"
                          confirmVariant="danger"
                          action={setSessionExcluded}
                        >
                          <input type="hidden" name="studyId" value={study.id} />
                          <input type="hidden" name="sessionId" value={session.id} />
                          <input type="hidden" name="excluded" value="true" />
                        </ConfirmActionDialog>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

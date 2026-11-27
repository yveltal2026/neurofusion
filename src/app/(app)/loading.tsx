import { WorkspaceFrame } from "@/components/workspace-appearance";

/** Estado de carga del espacio de trabajo con motivo oficial de dos puntos Aesteros. */
export default function AppLoading() {
  return (
    <WorkspaceFrame>
      <div className="animate-rise space-y-6" aria-busy="true" role="status">
        <span className="sr-only">Cargando</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2" aria-hidden="true">
            <span className="aesteros-dot-solid size-3 rounded-full bg-heading" />
            <span className="aesteros-dot-fuzzy size-3 rounded-full bg-primary blur-[1.5px]" />
          </span>
          <span className="text-xs font-semibold tracking-wide text-muted">
            Preparando vista…
          </span>
        </div>

        <div className="space-y-2">
          <div className="h-3 w-32 rounded-full bg-border/60" />
          <div className="h-8 w-64 rounded-lg bg-border/70" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="h-36 rounded-xl border border-border bg-surface/60" />
          <div className="h-36 rounded-xl border border-border bg-surface/60" />
          <div className="hidden h-36 rounded-xl border border-border bg-surface/60 lg:block" />
        </div>
      </div>
    </WorkspaceFrame>
  );
}

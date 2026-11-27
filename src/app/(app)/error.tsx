"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BrandIllustration } from "@/components/brand/illustration";
import { Button, buttonClass } from "@/components/ui/button";
import { WorkspaceFrame } from "@/components/workspace-appearance";

/** Error inesperado en una pantalla del investigador: mensaje claro y reintento. */
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <WorkspaceFrame>
      <div className="glass-panel mx-auto max-w-xl space-y-4 rounded-panel px-6 py-12 text-center">
        <BrandIllustration name="error" className="mx-auto w-36" />
        <h1 className="text-3xl font-bold tracking-tight">No pudimos mostrar esta pantalla</h1>
        <p className="text-muted">
          Ocurrió un error inesperado. Tus datos no se perdieron. Intenta de nuevo; si se repite, comparte este código con soporte:
          {error.digest ? <code className="ml-1 rounded bg-foreground/5 px-1.5 py-0.5 font-mono text-sm">{error.digest}</code> : " (sin código)"}.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => retry()}>
            Intentar de nuevo
          </Button>
          <Link href="/projects" className={buttonClass("secondary")}>
            Ir a proyectos
          </Link>
        </div>
      </div>
    </WorkspaceFrame>
  );
}

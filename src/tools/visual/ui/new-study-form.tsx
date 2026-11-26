"use client";

import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { createVisualStudy } from "../actions";

export function NewVisualStudyForm({ projectId }: { projectId: string }) {
  const [name, setName] = useState("");
  const [objective, setObjective] = useState("");
  const [brand, setBrand] = useState("");
  const [audience, setAudience] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const config = { mode: "pieces" as const, objective, brand, audience };
    start(async () => {
      const res = await createVisualStudy({ projectId, name, config });
      if (res?.error) setError(res.error);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Field label="Nombre del estudio">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={160}
          placeholder="Campaña Buen Fin · piezas Meta"
        />
      </Field>

      <Field
        label="Objetivo"
        hint="Qué debe lograr el material. La IA evalúa contra esto."
      >
        <Textarea
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          required
          maxLength={600}
          placeholder="Que el usuario identifique la promoción de 12 MSI y haga clic en «Comprar»."
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Marca (opcional)">
          <Input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            maxLength={120}
          />
        </Field>
        <Field label="Público objetivo (opcional)">
          <Input
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            maxLength={400}
            placeholder="Mujeres 25–44, CDMX y GDL, compra desde celular"
          />
        </Field>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Creando…" : "Crear estudio"}
      </Button>
    </form>
  );
}

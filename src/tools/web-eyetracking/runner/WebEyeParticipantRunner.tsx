"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  ConsentCheck,
  FactList,
  ParticipantScreen,
  ReadingPanel,
  ScreenHeader,
  Section,
  StatusScreen,
} from "@/components/participant";
import { Button } from "@/components/ui/button";
import type { WebEyetrackingConfig } from "../config";

const WebEyeCaptureRunner = dynamic(
  () => import("./WebEyeCaptureRunner").then((m) => m.WebEyeCaptureRunner),
  {
    ssr: false,
    loading: () => <p className="px-4 py-8 text-center">Cargando calibración y cámara…</p>,
  },
);

export function WebEyeParticipantRunner({
  token,
  studyName,
  config,
  preview,
  done,
}: {
  token: string;
  studyName: string;
  config: WebEyetrackingConfig;
  preview: boolean;
  done: boolean;
}) {
  const [accepted, setAccepted] = useState(false);

  if (done) {
    return (
      <StatusScreen icon="check" title="¡Gracias por participar!">
        <p>Tu recorrido web quedó registrado correctamente.</p>
      </StatusScreen>
    );
  }

  // En modo sin código o vista previa ejecutamos calibración y captura dentro de Aesteros.
  if (config.mode === "no_code_captures" || preview) {
    return (
      <WebEyeCaptureRunner
        token={token}
        studyName={studyName}
        config={config}
        preview={preview}
        done={done}
      />
    );
  }

  // Modo sitio en vivo (live_snippet): consentimiento en Aesteros y redirección con ?nf_token=...
  // donde el snippet ejecuta la calibración de cámara y seguimiento ocular sobre el sitio real.
  const handleRedirect = () => {
    const url = new URL(config.targetUrl);
    url.searchParams.set("nf_token", token);
    window.location.href = url.toString();
  };

  return (
    <ParticipantScreen>
      <ScreenHeader
        icon="eye"
        title={studyName}
        lead={`Evaluarás ${config.targetUrl} siguiendo ${config.steps.length} paso(s) breves con calibración de cámara web (${config.calibration.points} puntos).`}
      />

      <Section title="Cómo funciona">
        <FactList
          items={[
            {
              icon: "target",
              text: `Al entrar al sitio realizarás una calibración de ${config.calibration.points} puntos con tu cámara web.`,
            },
            {
              icon: "eye",
              text: "Verás una barra flotante con las instrucciones paso a paso.",
            },
            {
              icon: "lock",
              text: "El video de tu cámara nunca se guarda ni se envía a Aesteros.",
            },
          ]}
        />
      </Section>

      <Section icon="lock" title="Tu privacidad">
        <ReadingPanel>
          <p className="text-sm leading-relaxed">
            Tu cámara se procesa localmente en el navegador. Solo se almacenan coordenadas de mirada normalizadas, desplazamiento (scroll), clics y calidad de calibración.
          </p>
        </ReadingPanel>
      </Section>

      <ConsentCheck checked={accepted} onChange={setAccepted}>
        Acepto usar mi cámara para calibrar y participar en esta evaluación de usabilidad web.
      </ConsentCheck>

      <Button size="lg" className="w-full" disabled={!accepted} onClick={handleRedirect}>
        Ir al sitio y calibrar cámara
      </Button>
    </ParticipantScreen>
  );
}

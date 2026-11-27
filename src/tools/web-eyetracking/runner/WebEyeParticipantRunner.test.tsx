// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { WebEyetrackingConfig } from "../config";
import { WebEyeParticipantRunner } from "./WebEyeParticipantRunner";

afterEach(cleanup);

const baseConfig: WebEyetrackingConfig = {
  mode: "no_code_captures",
  targetUrl: "https://ejemplo.com",
  allowedOrigins: ["https://ejemplo.com"],
  steps: [
    {
      id: "S1",
      title: "Inicio",
      instruction: "Explora la portada.",
      advanceOn: "manual",
    },
  ],
  calibration: { points: 9, maxDurationSeconds: 180 },
};

describe("WebEyeParticipantRunner", () => {
  it("pide consentimiento y pasa a ajuste de pantalla/calibración antes de iniciar pasos en modo sin código", async () => {
    render(
      <WebEyeParticipantRunner
        token={"a".repeat(43)}
        studyName="Estudio Web"
        config={baseConfig}
        preview={false}
        done={false}
      />,
    );

    expect(await screen.findByText(/calibración de mirada por cámara web/i)).toBeTruthy();
    const nextBtn = await screen.findByRole("button", {
      name: /Continuar a ajuste de pantalla/i,
    });
    expect((nextBtn as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("checkbox"));
    expect((nextBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(nextBtn);

    expect(await screen.findByText(/Tu pantalla y postura/i)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Iniciar cámara y calibración \(9 puntos\)/i }),
    ).toBeTruthy();
    expect(screen.queryByText(/Paso 1 de 1/i)).toBeNull();
  });

  it("en modo sitio en vivo explica la calibración previa al redireccionamiento", () => {
    render(
      <WebEyeParticipantRunner
        token={"b".repeat(43)}
        studyName="Estudio Live"
        config={{ ...baseConfig, mode: "live_snippet", calibration: { points: 5, maxDurationSeconds: 180 } }}
        preview={false}
        done={false}
      />,
    );

    expect(screen.getByText(/calibración de 5 puntos con tu cámara web/i)).toBeTruthy();
    const goBtn = screen.getByRole("button", { name: /Ir al sitio y calibrar cámara/i });
    expect((goBtn as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    expect((goBtn as HTMLButtonElement).disabled).toBe(false);
  });
});

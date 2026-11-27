"use client";

import { useEffect, useRef, useState } from "react";
import {
  checkCdnReachable,
  checkModelAssets,
  createWebEyeTrackEngine,
  EngineError,
  type GazeEngine,
} from "@/lab/eyetracking/engine";
import { LIGHTING_MESSAGES, observeLighting, type LightingStatus } from "@/lab/eyetracking/lighting";
import { LOADING_LABELS, STARTUP_TIMEOUT_MS, type LoadingStep } from "@/lab/eyetracking/loading";

function postToParent(payload: Record<string, unknown>) {
  if (typeof window === "undefined" || window.parent === window) return;
  window.parent.postMessage({ source: "aesteros-eyetrack", ...payload }, "*");
}

export function EmbedEyeTracker() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<GazeEngine | null>(null);
  const [statusText, setStatusText] = useState("Iniciando cámara y modelo de mirada…");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [lighting, setLighting] = useState<LightingStatus>("checking");
  const [restartKey, setRestartKey] = useState(0);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { source?: string; type?: string } | null;
      if (!data || data.source !== "aesteros-eyetrack-host") return;
      if (data.type === "stop") {
        engineRef.current?.stop();
        engineRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
      } else if (data.type === "restart") {
        setRestartKey((k) => k + 1);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let stopLighting: (() => void) | undefined;
    const video = videoRef.current;
    if (!video) return;

    const timer = setTimeout(() => {
      if (cancelled) return;
      engineRef.current?.stop();
      engineRef.current = null;
      const msg = "No se pudo completar la carga de la cámara en 90 s. Verifica tu conexión y permisos.";
      setErrorText(msg);
      postToParent({ type: "error", kind: "timeout", message: msg });
    }, STARTUP_TIMEOUT_MS);

    const report = (step: LoadingStep) => {
      if (cancelled) return;
      const label = LOADING_LABELS[step];
      setStatusText(label);
      postToParent({ type: "progress", step, label });
    };

    async function boot() {
      setErrorText(null);
      report("checking-model");
      try {
        await checkModelAssets();
        if (cancelled) return;
        report("checking-downloads");
        await checkCdnReachable();
        if (cancelled) return;
        report("loading-code");
        const engine = createWebEyeTrackEngine();
        if (cancelled) return;
        engineRef.current = engine;
        const { readyMs } = await engine.start(
          video!,
          (frame) => {
            if (cancelled) return;
            const vw = Math.max(window.innerWidth, 1);
            const vh = Math.max(window.innerHeight, 1);
            const valid = frame.x !== null && frame.y !== null && Number.isFinite(frame.x) && Number.isFinite(frame.y);
            postToParent({
              type: "frame",
              t: frame.t,
              nx: valid ? frame.x! / vw : null,
              ny: valid ? frame.y! / vh : null,
              faceDetected: frame.faceDetected ?? valid,
              valid,
            });
          },
          (failure) => {
            if (cancelled) return;
            setErrorText(failure.message);
            postToParent({ type: "error", kind: failure.kind, message: failure.message });
          },
          report,
        );
        if (cancelled) {
          engine.stop();
          return;
        }
        clearTimeout(timer);
        setStatusText("Cámara lista");
        postToParent({ type: "ready", engineId: engine.id, readyMs: Math.round(readyMs) });
        stopLighting = observeLighting(video!, (nextStatus) => {
          if (cancelled) return;
          setLighting(nextStatus);
          postToParent({
            type: "lighting",
            status: nextStatus,
            message: LIGHTING_MESSAGES[nextStatus],
          });
        });
      } catch (err) {
        clearTimeout(timer);
        if (cancelled) return;
        const kind = err instanceof EngineError ? err.kind : "camera-error";
        const message = err instanceof Error ? err.message : "No se pudo iniciar la cámara.";
        setErrorText(message);
        postToParent({ type: "error", kind, message });
      }
    }

    void boot();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopLighting?.();
      engineRef.current?.stop();
      engineRef.current = null;
      if (video.srcObject) video.srcObject = null;
    };
  }, [restartKey]);

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-black text-white">
      <video
        ref={videoRef}
        id="webeyetrack-video"
        autoPlay
        muted
        playsInline
        width={640}
        height={480}
        aria-label="Vista previa de cámara para calibración"
        className="size-full -scale-x-100 object-cover"
      />
      <span className="sr-only" role="status">
        {errorText ?? `${statusText} · ${LIGHTING_MESSAGES[lighting]}`}
      </span>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Callout,
  ConsentCheck,
  FactList,
  ParticipantScreen,
  ReadingPanel,
  ScreenHeader,
  Section,
  StatusScreen,
} from "@/components/participant";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  applyCalibration,
  assessFixation,
  fitCalibration,
  fixationWindowMs,
  moveSaturatedTarget,
  weakCalibrationPoints,
  type CalibrationFit,
  type CalibrationPair,
} from "@/lab/eyetracking/calibration";
import {
  checkCdnReachable,
  checkModelAssets,
  createWebEyeTrackEngine,
  EngineError,
  type GazeEngine,
} from "@/lab/eyetracking/engine";
import { LIGHTING_MESSAGES, observeLighting, type LightingStatus } from "@/lab/eyetracking/lighting";
import { LOADING_LABELS, STARTUP_TIMEOUT_MS, type LoadingStep } from "@/lab/eyetracking/loading";
import {
  THRESHOLDS,
  evaluateTarget,
  frameStats,
  summarize,
  verdict,
  type DeviceType,
  type GazeFrame,
  type Point,
  type TargetResult,
} from "@/lab/eyetracking/metrics";
import { screenWidthCm, screenWidthFromReference, type ScreenFormat } from "@/lab/eyetracking/screen";
import type { WebEyetrackingConfig } from "../config";
import {
  webCalibrationGrid,
  webValidationTargets,
  type WebCalibrationValidation,
} from "../engine/calibration";
import type { WebStepEvent } from "../engine/metrics";
import type { RawWebGazeSample } from "../engine/normalize";

type Stage =
  | "consent"
  | "screen"
  | "loading"
  | "position"
  | "calibration"
  | "countdown"
  | "validation"
  | "calib_results"
  | "running"
  | "saving"
  | "done";

const SETTLE_MS = 900;
const MEASURE_MS = 1400;
const CALIB_ACTIVATE_MS = 1100;
const COUNTDOWN_S = 3;
const MAX_FRAMES = 20_000;
const GAZE_SAMPLE_INTERVAL_MS = 90;

const PRESETS: Record<DeviceType, { inches: string; distanceCm: string; label: string }> = {
  laptop: { inches: "14", distanceCm: "50", label: "Laptop / escritorio" },
  phone: { inches: "6.1", distanceCm: "30", label: "Celular" },
  tablet: { inches: "11", distanceCm: "40", label: "Tableta" },
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function guessDevice(): DeviceType {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "laptop";
  }
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (!coarse) return "laptop";
  return Math.min(window.screen.width, window.screen.height) < 600 ? "phone" : "tablet";
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

export function WebEyeCaptureRunner({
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
  const calibPointCount = config.calibration.points;
  const [stage, setStage] = useState<Stage>(done ? "done" : "consent");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<LoadingStep>("checking-model");

  // Pantalla y geometría
  const [device, setDevice] = useState<DeviceType>(guessDevice);
  const [inches, setInches] = useState("");
  const [screenMeasurement, setScreenMeasurement] = useState<"reference-card" | "diagonal">("reference-card");
  const [referenceWidth, setReferenceWidth] = useState(200);
  const [measuredReferenceWidth, setMeasuredReferenceWidth] = useState(200);
  const [referenceConfirmed, setReferenceConfirmed] = useState(false);
  const [referenceGeometry, setReferenceGeometry] = useState("");
  const [screenFormat, setScreenFormat] = useState<ScreenFormat>("auto");
  const [distanceCm, setDistanceCm] = useState(() => PRESETS[guessDevice()].distanceCm);
  const [glasses, setGlasses] = useState(false);
  const [maxCardWidth, setMaxCardWidth] = useState(() =>
    Math.max(80, Math.min(520, document.documentElement.clientWidth - 8)),
  );
  const referenceCardRef = useRef<HTMLDivElement | null>(null);
  const screenGeometryKey = () =>
    `${window.screen.width}:${window.screen.height}:${window.devicePixelRatio}:${window.innerWidth}`;

  useEffect(() => {
    const invalidate = () => {
      if (referenceGeometry !== screenGeometryKey()) setReferenceConfirmed(false);
      setMaxCardWidth(Math.max(80, Math.min(520, document.documentElement.clientWidth - 8)));
    };
    window.addEventListener("resize", invalidate);
    return () => window.removeEventListener("resize", invalidate);
  }, [referenceGeometry]);

  const physicalScreenWidth =
    screenMeasurement === "reference-card"
      ? screenWidthFromReference(measuredReferenceWidth, window.screen.width)
      : screenWidthCm(Number(inches), screenFormat, window.screen.width, window.screen.height);

  // Estado de cámara, calibración y validación
  const [lightingStatus, setLightingStatus] = useState<LightingStatus>("checking");
  const [live, setLive] = useState({
    fps: 0,
    validFps: 0,
    faceOk: false,
    gazeOk: false,
    slow: false,
  });
  const [calibPoints, setCalibPoints] = useState<Point[]>([]);
  const [calibIndex, setCalibIndex] = useState(0);
  const [armedIndex, setArmedIndex] = useState(-1);
  const [samplingIndex, setSamplingIndex] = useState(-1);
  const [reviewingCalibration, setReviewingCalibration] = useState(false);
  const [countdown, setCountdown] = useState(COUNTDOWN_S);
  const [valTargets, setValTargets] = useState<Point[]>([]);
  const [valIndex, setValIndex] = useState(0);
  const [validationResult, setValidationResult] = useState<WebCalibrationValidation | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);

  // Estado de sesión web
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [busySession, setBusySession] = useState(false);

  // Referencias mutables de runtime
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoParkingRef = useRef<HTMLDivElement | null>(null);
  const videoPreviewRef = useRef<HTMLDivElement | null>(null);
  const stimulusRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GazeEngine | null>(null);
  const startupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runIdRef = useRef(0);
  const framesRef = useRef<GazeFrame[]>([]);
  const rawFramesRef = useRef<GazeFrame[]>([]);
  const calibrationFitRef = useRef<CalibrationFit | null>(null);
  const calibrationPairsRef = useRef<CalibrationPair[]>([]);
  const calibrationQueueRef = useRef<number[]>([]);
  const calibrationReviewDoneRef = useRef(false);
  const relocatedPointsRef = useRef<number[]>([]);
  const calibrationViewportRef = useRef({ width: 0, height: 0 });
  const lastClickRef = useRef(0);
  const dotShownAtRef = useRef(0);

  // Referencias para muestreo durante el recorrido web
  const stageRef = useRef<Stage>(stage);
  const stepIndexRef = useRef(stepIndex);
  const startedAtRef = useRef<number>(0);
  const lastGazeSampleAtRef = useRef<number>(0);
  const eventsRef = useRef<WebStepEvent[]>([]);
  const samplesRef = useRef<RawWebGazeSample[]>([]);
  const validationRef = useRef<WebCalibrationValidation | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    stepIndexRef.current = stepIndex;
  }, [stepIndex]);

  // Video DOM gestionado fuera de React para conservar el MediaStream entre pantallas
  useEffect(() => {
    const video = videoRef.current ?? document.createElement("video");
    videoRef.current = video;
    video.id = "webeyetrack-video";
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.width = 640;
    video.height = 480;
    const show = stage === "loading" || stage === "position";
    video.setAttribute("aria-label", "Vista de tu cámara");
    video.setAttribute("aria-hidden", String(!show));
    video.className = show
      ? "mx-auto aspect-4/3 w-60 max-w-full -scale-x-100 rounded-md border border-border bg-black object-contain"
      : "pointer-events-none fixed top-0 left-0 size-px opacity-0";
    (videoPreviewRef.current ?? videoParkingRef.current)?.appendChild(video);
    if (video.srcObject) {
      void video.play().catch(() => setError("No se pudo reanudar la cámara. Vuelve a iniciarla."));
    }
  }, [stage]);

  useEffect(() => () => { videoRef.current?.remove(); }, []);

  useEffect(() => {
    if (stage !== "position" || !videoRef.current) return;
    const simulated =
      new URLSearchParams(window.location.search).get("engine") === "fake" && preview;
    return observeLighting(videoRef.current, setLightingStatus, simulated);
  }, [stage, preview]);

  // Evita que WebEyeTrack capture clics globales para su adaptador interno
  useEffect(() => {
    const block = (e: MouseEvent) => e.stopPropagation();
    document.addEventListener("click", block);
    return () => document.removeEventListener("click", block);
  }, []);

  const teardown = useCallback(() => {
    runIdRef.current++;
    if (startupTimerRef.current) clearTimeout(startupTimerRef.current);
    startupTimerRef.current = null;
    engineRef.current?.stop();
    engineRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => teardown, [teardown]);

  // Pantalla completa sin scroll durante calibración y validación
  const immersive =
    stage === "calibration" || stage === "countdown" || stage === "validation";
  useEffect(() => {
    if (!immersive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [immersive]);

  useEffect(() => {
    if (!["calibration", "countdown", "validation"].includes(stage)) return;
    const interrupt = (event: Event) => {
      if (
        event.type === "resize" &&
        window.innerWidth === calibrationViewportRef.current.width &&
        window.innerHeight === calibrationViewportRef.current.height
      ) {
        return;
      }
      runIdRef.current++;
      calibrationFitRef.current = null;
      setError("La calibración se interrumpió o cambió el tamaño de la ventana. Repite la calibración.");
      setStage("position");
    };
    const visibility = (event: Event) => {
      if (document.hidden) interrupt(event);
    };
    window.addEventListener("resize", interrupt);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("resize", interrupt);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [stage]);

  // Indicadores en vivo de cámara y seguimiento
  useEffect(() => {
    if (stage !== "position" && stage !== "running") return;
    const id = setInterval(() => {
      const now = performance.now();
      const recent = framesRef.current.filter((f) => f.t > now - 1000);
      setLive({
        fps: recent.length,
        validFps: recent.filter((f) => f.x !== null && f.y !== null).length,
        faceOk: recent.some((f) => f.faceDetected ?? f.x !== null),
        gazeOk: recent.some((f) => f.x !== null && f.y !== null),
        slow:
          now - (framesRef.current[0]?.t ?? now) >= 2000 &&
          recent.length < THRESHOLDS.minFps,
      });
    }, 400);
    return () => clearInterval(id);
  }, [stage]);

  const onFrame = useCallback(
    (f: GazeFrame) => {
      rawFramesRef.current.push(f);
      if (rawFramesRef.current.length > MAX_FRAMES) {
        rawFramesRef.current.splice(0, MAX_FRAMES / 2);
      }
      const fit = calibrationFitRef.current;
      if (fit && f.x !== null && f.y !== null) {
        const mapped = applyCalibration(fit, {
          x: f.x / window.innerWidth,
          y: f.y / window.innerHeight,
        });
        f = {
          ...f,
          x: mapped.x * window.innerWidth,
          y: mapped.y * window.innerHeight,
        };
      }
      framesRef.current.push(f);
      if (framesRef.current.length > MAX_FRAMES) {
        framesRef.current.splice(0, MAX_FRAMES / 2);
      }

      // En fase `running`, registra muestras de mirada calibradas (nunca mousemove)
      if (
        stageRef.current === "running" &&
        fit &&
        f.x !== null &&
        f.y !== null &&
        Number.isFinite(f.x) &&
        Number.isFinite(f.y)
      ) {
        const nowPerf = performance.now();
        if (nowPerf - lastGazeSampleAtRef.current < GAZE_SAMPLE_INTERVAL_MS) return;
        lastGazeSampleAtRef.current = nowPerf;
        const step = config.steps[stepIndexRef.current];
        if (!step) return;
        const vw = Math.max(window.innerWidth, 100);
        const vh = Math.max(window.innerHeight, 100);
        const docEl = document.documentElement;
        const docW = Math.max(docEl.scrollWidth || vw, vw);
        const docH = Math.max(docEl.scrollHeight || vh, vh);
        samplesRef.current.push({
          t: Math.max(0, Math.round(Date.now() - startedAtRef.current)),
          x: clamp01(f.x / vw),
          y: clamp01(f.y / vh),
          scrollX: Math.max(0, Math.round(window.scrollX || 0)),
          scrollY: Math.max(0, Math.round(window.scrollY || 0)),
          vw,
          vh,
          docW,
          docH,
          stepId: step.id,
          kind: "gaze",
        });
      }
    },
    [config.steps],
  );

  async function startCameraAndModels() {
    setError(null);
    setLightingStatus("checking");
    const referenceOk =
      screenMeasurement !== "reference-card" ||
      (referenceConfirmed && referenceGeometry === screenGeometryKey());
    const geometryOk =
      referenceOk &&
      Number.isFinite(physicalScreenWidth) &&
      Number.isFinite(Number(distanceCm)) &&
      Number(distanceCm) >= 10 &&
      Number(distanceCm) <= 200;

    if (!geometryOk) {
      setError(
        screenMeasurement === "reference-card"
          ? "Ajusta y confirma la tarjeta con el tamaño actual de pantalla. Indica una distancia entre 10 y 200 cm."
          : "Indica una diagonal entre 3 y 100 pulgadas y una distancia entre 10 y 200 cm.",
      );
      return;
    }

    const run = ++runIdRef.current;
    let currentStep: LoadingStep = "checking-model";
    const report = (step: LoadingStep) => {
      currentStep = step;
      if (run === runIdRef.current) setLoadingStep(step);
    };
    report("checking-model");
    setStage("loading");

    const timer = setTimeout(() => {
      if (run !== runIdRef.current) return;
      teardown();
      setError(
        `No se pudo completar la preparación en 90 segundos (${LOADING_LABELS[currentStep]}). Revisa tu conexión e intenta de nuevo.`,
      );
      setStage("screen");
    }, STARTUP_TIMEOUT_MS);
    startupTimerRef.current = timer;

    try {
      const fake = new URLSearchParams(window.location.search).get("engine") === "fake";
      if (!preview && fake) {
        throw new EngineError(
          "El simulador sólo está disponible en la vista previa del estudio.",
          "model-missing",
        );
      }
      if (!fake) {
        await checkModelAssets();
        if (run !== runIdRef.current) return;
        report("checking-downloads");
        await checkCdnReachable();
        if (run !== runIdRef.current) return;
      }
      report("loading-code");
      const engine = fake
        ? (await import("@/lab/eyetracking/engine.fake")).createFakeEngine()
        : createWebEyeTrackEngine();
      if (run !== runIdRef.current) return;
      engineRef.current = engine;
      framesRef.current = [];
      rawFramesRef.current = [];
      calibrationFitRef.current = null;
      const video = videoRef.current;
      if (!video) throw new EngineError("No se encontró el elemento de video.", "camera-error");

      await engine.start(
        video,
        onFrame,
        (failure) => {
          runIdRef.current++;
          engineRef.current?.stop();
          engineRef.current = null;
          framesRef.current = [];
          rawFramesRef.current = [];
          setLive({ fps: 0, validFps: 0, faceOk: false, gazeOk: false, slow: false });
          calibrationFitRef.current = null;
          setError(failure.message);
          setStage("position");
        },
        report,
      );
      if (run !== runIdRef.current) {
        engine.stop();
        return;
      }
      setStage("position");
    } catch (err) {
      if (run !== runIdRef.current) return;
      engineRef.current?.stop();
      engineRef.current = null;
      setError(err instanceof Error ? err.message : "No se pudo iniciar la cámara.");
      setStage("screen");
    } finally {
      clearTimeout(timer);
      if (startupTimerRef.current === timer) startupTimerRef.current = null;
    }
  }

  function startCalibration() {
    if (!engineRef.current) {
      setError("Vuelve a iniciar la cámara antes de calibrar.");
      return;
    }
    if (lightingStatus !== "good") {
      setError(LIGHTING_MESSAGES[lightingStatus]);
      setStage("position");
      return;
    }
    runIdRef.current++;
    calibrationFitRef.current = null;
    calibrationPairsRef.current = [];
    calibrationReviewDoneRef.current = false;
    relocatedPointsRef.current = [];
    setReviewingCalibration(false);
    setValidationResult(null);
    validationRef.current = null;
    calibrationViewportRef.current = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    setError(null);
    const points = webCalibrationGrid(
      calibPointCount,
      window.innerWidth,
      window.innerHeight,
    );
    calibrationQueueRef.current = points.map((_, i) => i).slice(1);
    setCalibPoints(points);
    setCalibIndex(0);
    setArmedIndex(-1);
    setSamplingIndex(-1);
    lastClickRef.current = 0;
    setStage("calibration");
  }

  useEffect(() => {
    if (stage !== "calibration") return;
    dotShownAtRef.current = performance.now();
    const id = setTimeout(() => setArmedIndex(calibIndex), CALIB_ACTIVATE_MS);
    return () => clearTimeout(id);
  }, [stage, calibIndex, calibPoints]);

  const dotActive = stage === "calibration" && armedIndex === calibIndex;
  const dotSampling = stage === "calibration" && samplingIndex === calibIndex;

  async function onCalibrationDot() {
    setError(null);
    const now = performance.now();
    if (now - lastClickRef.current < 900) return;
    lastClickRef.current = now;
    setArmedIndex(-1);
    setSamplingIndex(calibIndex);

    const runId = runIdRef.current;
    const viewport = calibrationViewportRef.current;
    let fixation: ReturnType<typeof assessFixation> = { ok: false, reason: "unstable" };
    const recentFrom = Math.max(now - 2000, rawFramesRef.current[0]?.t ?? now - 2000);
    const captureMs = fixationWindowMs(frameStats(rawFramesRef.current, recentFrom, now).fps);
    await sleep(Math.max(950, Math.min(captureMs + 150, 1050)));

    while (performance.now() - now <= 3200) {
      if (runId !== runIdRef.current) return;
      const end = performance.now();
      fixation = assessFixation(
        rawFramesRef.current,
        Math.max(now + 150, end - captureMs),
        end,
        viewport,
      );
      if (fixation.ok || fixation.reason === "saturated") break;
      const preFrom = Math.max(dotShownAtRef.current + 300, now - captureMs);
      const preTo = Math.min(end, now + 250);
      if (preTo - preFrom >= 500) {
        const preFix = assessFixation(rawFramesRef.current, preFrom, preTo, viewport);
        if (preFix.ok || preFix.reason === "saturated") {
          fixation = preFix;
          break;
        }
      }
      await sleep(180);
    }

    if (runId !== runIdRef.current) return;
    setSamplingIndex(-1);

    if (window.innerWidth !== viewport.width || window.innerHeight !== viewport.height) {
      setError("La ventana cambió de tamaño. Repite la calibración con la ventana estable.");
      setStage("position");
      return;
    }

    if (!fixation.ok) {
      if (fixation.reason === "saturated") {
        const point = calibPoints[calibIndex];
        const moved = moveSaturatedTarget(
          { x: point.x / viewport.width, y: point.y / viewport.height },
          fixation.saturation!,
        );
        if (moved && relocatedPointsRef.current.filter((i) => i === calibIndex).length < 3) {
          relocatedPointsRef.current.push(calibIndex);
          setCalibPoints((pts) =>
            pts.map((p, i) =>
              i === calibIndex
                ? { x: moved.x * viewport.width, y: moved.y * viewport.height }
                : p,
            ),
          );
          setError(
            "La estimación alcanzó el borde. Movimos este punto hacia el centro; míralo y vuelve a pulsarlo.",
          );
          return;
        }
        setError("La estimación sigue bloqueada en el borde. Ajusta la cámara y vuelve a calibrar.");
        return;
      }
      setError("No se obtuvo una fijación estable. Mantén la cabeza quieta, mira el punto y vuelve a pulsarlo.");
      setArmedIndex(calibIndex);
      return;
    }

    calibrationPairsRef.current[calibIndex] = {
      gaze: fixation.gaze,
      quality: fixation.quality,
      phase: "base",
      target: {
        x: calibPoints[calibIndex].x / viewport.width,
        y: calibPoints[calibIndex].y / viewport.height,
      },
    };

    const collected = calibrationPairsRef.current.filter(Boolean);
    if (collected.length >= calibPointCount) {
      try {
        calibrationFitRef.current = fitCalibration(collected, calibPointCount);
      } catch (cause) {
        calibrationFitRef.current = null;
        setError(cause instanceof Error ? cause.message : "No se pudo calibrar la mirada.");
        setStage("position");
        return;
      }
    }

    if (
      !calibrationQueueRef.current.length &&
      !calibrationReviewDoneRef.current &&
      calibPointCount === 9
    ) {
      calibrationReviewDoneRef.current = true;
      const weak = weakCalibrationPoints(calibrationPairsRef.current);
      calibrationQueueRef.current = weak;
      if (weak.length) {
        setReviewingCalibration(true);
        setError("Repetiremos los puntos menos estables antes de validar.");
      }
    }

    const next = calibrationQueueRef.current.shift();
    if (next === undefined) {
      try {
        calibrationFitRef.current = fitCalibration(
          calibrationPairsRef.current.filter(Boolean),
          calibPointCount,
        );
      } catch (cause) {
        calibrationFitRef.current = null;
        setError(cause instanceof Error ? cause.message : "No se pudo calibrar la mirada.");
        setStage("position");
        return;
      }
      setCountdown(COUNTDOWN_S);
      setStage("countdown");
    } else {
      setCalibIndex(next);
      if (next === calibIndex) setArmedIndex(next);
    }
  }

  const runValidation = useCallback(async () => {
    if (
      !calibrationFitRef.current ||
      window.innerWidth !== calibrationViewportRef.current.width ||
      window.innerHeight !== calibrationViewportRef.current.height
    ) {
      setError("La ventana cambió desde la calibración. Repite la calibración con el tamaño actual.");
      setStage("position");
      return;
    }
    const runId = ++runIdRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targets = webValidationTargets(calibPointCount, vw, vh);
    setValTargets(targets);
    setValIndex(0);
    setStage("validation");

    const startedAt = performance.now();
    const results: TargetResult[] = [];
    for (let i = 0; i < targets.length; i++) {
      setValIndex(i);
      const t0 = performance.now();
      await sleep(SETTLE_MS + MEASURE_MS);
      if (runIdRef.current !== runId) return;
      results.push(
        evaluateTarget(
          targets[i],
          framesRef.current,
          t0 + SETTLE_MS,
          t0 + SETTLE_MS + MEASURE_MS,
        ),
      );
    }
    const endedAt = performance.now();

    if (window.innerWidth !== vw || window.innerHeight !== vh) {
      setError("La ventana cambió de tamaño durante la validación. Repite la calibración.");
      setStage("position");
      return;
    }

    const stream = frameStats(framesRef.current, startedAt, endedAt);
    const geometry = {
      screenWidthPx: window.screen.width,
      screenWidthCm: physicalScreenWidth,
      distanceCm: Number(distanceCm),
    };
    const summary = summarize(results, geometry);
    const quality = verdict(summary, stream.fps, device);

    const payload: WebCalibrationValidation = {
      passed: quality.pass,
      measurementStatus: quality.pass ? "validated" : "unvalidated",
      points: calibPointCount,
      medianErrorDeg: summary.medianErrorDeg,
      medianErrorPx: summary.medianErrorPx,
      coverage: summary.coverage,
      fps: stream.fps,
      validRatio: stream.validRatio,
      reasons: quality.reasons,
      engineId: engineRef.current?.id ?? "unknown",
    };

    if (!quality.pass) setFailedAttempts((n) => n + 1);
    validationRef.current = payload;
    setValidationResult(payload);
    setStage("calib_results");
  }, [calibPointCount, device, distanceCm, physicalScreenWidth]);

  useEffect(() => {
    if (stage !== "countdown") return;
    const tick = setInterval(() => setCountdown((c) => Math.max(c - 1, 0)), 1000);
    const go = setTimeout(() => void runValidation(), COUNTDOWN_S * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(go);
    };
  }, [stage, runValidation]);

  const flushEvents = useCallback(
    async (isFinal: boolean, sid: string | null) => {
      if (preview || !sid) return;
      const batch = samplesRef.current.splice(0, 500);
      if (!batch.length && !isFinal) return;
      await fetch(`/api/s/${token}/web-eyetrack/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          validation: validationRef.current ?? {},
          stepEvents: eventsRef.current,
          samples: batch,
          final: isFinal,
        }),
      });
    },
    [preview, token],
  );

  // Envío periódico de lotes mientras el participante recorre los pasos
  useEffect(() => {
    if (stage !== "running" || preview || !sessionId) return;
    const id = setInterval(() => {
      void flushEvents(false, sessionId);
    }, 2500);
    return () => clearInterval(id);
  }, [stage, preview, sessionId, flushEvents]);

  async function beginStudySteps(allowLimited = false) {
    if (busySession) return;
    setError(null);
    if (allowLimited && validationRef.current) {
      const limited: WebCalibrationValidation = {
        ...validationRef.current,
        measurementStatus: "limited",
      };
      validationRef.current = limited;
      setValidationResult(limited);
    }

    if (preview) {
      startedAtRef.current = Date.now();
      eventsRef.current = [
        {
          stepId: config.steps[0].id,
          startedAtMs: 0,
          completedAtMs: null,
          completed: false,
          trigger: "manual",
        },
      ];
      setStepIndex(0);
      setStage("running");
      return;
    }

    setBusySession(true);
    try {
      const res = await fetch(`/api/s/${token}/web-eyetrack/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          viewport: { width: window.innerWidth, height: window.innerHeight },
          deviceType:
            device === "laptop" ? "desktop" : device === "phone" ? "mobile" : "tablet",
        }),
      });
      if (!res.ok) {
        setError("No se pudo iniciar la sesión. Intenta de nuevo.");
        return;
      }
      const data = (await res.json()) as { sessionId: string };
      setSessionId(data.sessionId);
      startedAtRef.current = Date.now();
      eventsRef.current = [
        {
          stepId: config.steps[0].id,
          startedAtMs: 0,
          completedAtMs: null,
          completed: false,
          trigger: "manual",
        },
      ];
      setStepIndex(0);
      setStage("running");
    } finally {
      setBusySession(false);
    }
  }

  const advance = async (trigger: "manual" | "hotspot" = "manual") => {
    const now = Math.max(0, Math.round(Date.now() - startedAtRef.current));
    const currentEv = eventsRef.current[stepIndex];
    if (currentEv) {
      currentEv.completedAtMs = now;
      currentEv.completed = true;
      currentEv.trigger = trigger;
    }
    if (stepIndex + 1 >= config.steps.length) {
      setStage("saving");
      try {
        if (!preview && sessionId) {
          // Vacía cualquier resto en lotes hasta completar
          while (samplesRef.current.length > 500) {
            await flushEvents(false, sessionId);
          }
          await flushEvents(true, sessionId);
        }
      } finally {
        teardown();
      }
      setStage("done");
      return;
    }
    const nextIdx = stepIndex + 1;
    eventsRef.current.push({
      stepId: config.steps[nextIdx].id,
      startedAtMs: now,
      completedAtMs: null,
      completed: false,
      trigger: "manual",
    });
    setStepIndex(nextIdx);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function changeDevice(next: DeviceType) {
    setDevice(next);
    setInches("");
    setReferenceConfirmed(false);
    setScreenFormat("auto");
    setDistanceCm(PRESETS[next].distanceCm);
  }

  const step = config.steps[stepIndex];

  return (
    <>
      <div ref={videoParkingRef} />

      {stage === "done" ? (
        <StatusScreen icon="check" title="¡Gracias por participar!">
          <p>
            {preview
              ? "Vista previa completada (no se guardaron datos)."
              : "Tu recorrido web y calibración ocular quedaron registrados correctamente."}
          </p>
        </StatusScreen>
      ) : null}

      {stage === "consent" ? (
        <ParticipantScreen>
          <ScreenHeader
            icon="eye"
            eyebrow={preview ? "Vista previa (sin guardar datos)" : "Paso 1 de 2"}
            title={studyName}
            lead={`Evaluarás ${config.targetUrl} siguiendo ${config.steps.length} paso(s) con calibración de mirada por cámara web (${calibPointCount} puntos).`}
          />

          <Section title="Cómo funciona">
            <FactList
              items={[
                { icon: "user", text: "Te acomodas frente a la cámara con buena iluminación." },
                {
                  icon: "target",
                  text: `Realizas una calibración rápida de ${calibPointCount} puntos y comprobación de precisión.`,
                },
                {
                  icon: "eye",
                  text: "Exploras los pasos con scroll mientras se registra tu mirada.",
                },
              ]}
            />
          </Section>

          <Section icon="lock" title="Tu privacidad">
            <ReadingPanel>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                <li>El video de tu cámara se procesa únicamente en este dispositivo y no se envía a Aesteros.</li>
                <li>Se almacenan solo coordenadas normalizadas de mirada, clics, scroll y calidad de calibración.</li>
              </ul>
            </ReadingPanel>
          </Section>

          <ConsentCheck checked={accepted} onChange={setAccepted}>
            Acepto usar la cámara para calibrar y registrar coordenadas de mirada durante esta evaluación web.
          </ConsentCheck>

          {error ? <Alert tone="error">{error}</Alert> : null}

          <Button
            size="lg"
            className="w-full"
            disabled={!accepted}
            onClick={() => {
              setError(null);
              setStage("screen");
            }}
          >
            Continuar a ajuste de pantalla
          </Button>
        </ParticipantScreen>
      ) : null}

      {stage === "screen" ? (
        <ParticipantScreen>
          <ScreenHeader
            icon="device"
            eyebrow={preview ? "Vista previa (sin guardar datos)" : "Paso 2 de 2"}
            title="Tu pantalla y postura"
            lead="Necesitamos el tamaño aproximado de tu pantalla para medir la precisión angular de la calibración."
          />
          <ReadingPanel>
            <div className="space-y-4">
              <Field label="Dispositivo">
                <select
                  className="min-h-11 w-full rounded-md border border-control bg-background px-3.5 py-2.5 text-sm"
                  value={device}
                  onChange={(e) => changeDevice(e.target.value as DeviceType)}
                >
                  {(Object.keys(PRESETS) as DeviceType[]).map((d) => (
                    <option key={d} value={d}>
                      {PRESETS[d].label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Cómo ajustar el tamaño de pantalla">
                <select
                  className="min-h-11 w-full rounded-md border border-control bg-background px-3.5 py-2.5 text-sm"
                  value={screenMeasurement}
                  onChange={(e) =>
                    setScreenMeasurement(e.target.value as "reference-card" | "diagonal")
                  }
                >
                  <option value="reference-card">Usar una tarjeta (sin saber pulgadas)</option>
                  <option value="diagonal">Conozco las pulgadas de mi pantalla</option>
                </select>
              </Field>

              {screenMeasurement === "reference-card" ? (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed">
                    Coloca una tarjeta de tamaño bancario en vertical sobre la pantalla y ajusta el recuadro hasta que coincida.
                  </p>
                  <div className="grid grid-cols-1 justify-items-center" aria-hidden="true">
                    <div
                      ref={referenceCardRef}
                      className="flex items-center justify-center rounded-xl border-2 border-dashed border-control bg-background text-center text-sm text-muted"
                      style={{
                        width: referenceWidth,
                        maxWidth: "calc(100vw - 8px)",
                        aspectRatio: "53.98 / 85.6",
                      }}
                    >
                      Tarjeta en vertical
                    </div>
                  </div>
                  <Field label="Ajustar tarjeta">
                    <input
                      className="w-full"
                      type="range"
                      min="80"
                      max={maxCardWidth}
                      step="1"
                      value={referenceWidth}
                      onChange={(e) => {
                        setReferenceWidth(Number(e.target.value));
                        setReferenceConfirmed(false);
                      }}
                    />
                  </Field>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={referenceConfirmed}
                      onChange={(e) => {
                        setReferenceConfirmed(e.target.checked);
                        setReferenceGeometry(screenGeometryKey());
                        setMeasuredReferenceWidth(
                          referenceCardRef.current?.getBoundingClientRect().width ?? 0,
                        );
                      }}
                    />
                    El dibujo coincide con mi tarjeta
                  </label>
                </div>
              ) : (
                <>
                  <Field label="Tamaño de pantalla (pulgadas)">
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="3"
                      max="100"
                      placeholder={PRESETS[device].inches}
                      value={inches}
                      onChange={(e) => setInches(e.target.value)}
                    />
                  </Field>
                  <Field label="Formato de pantalla">
                    <select
                      className="min-h-11 w-full rounded-md border border-control bg-background px-3.5 py-2.5 text-sm"
                      value={screenFormat}
                      onChange={(e) => setScreenFormat(e.target.value as ScreenFormat)}
                    >
                      <option value="auto">Detectar formato de la pantalla</option>
                      <option value="16:9">Estándar 16:9</option>
                      <option value="16:10">Estándar 16:10</option>
                      <option value="4:3">Estándar 4:3</option>
                      <option value="21:9">Ultrawide 21:9</option>
                      <option value="32:9">Super ultrawide 32:9</option>
                    </select>
                  </Field>
                </>
              )}

              <Field label="Distancia a los ojos (cm)">
                <Input
                  type="number"
                  inputMode="decimal"
                  step="1"
                  min="10"
                  max="200"
                  value={distanceCm}
                  onChange={(e) => setDistanceCm(e.target.value)}
                />
              </Field>

              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={glasses}
                  onChange={(e) => setGlasses(e.target.checked)}
                  className="size-4"
                />
                Usa lentes
              </label>
            </div>
          </ReadingPanel>

          {error ? <Alert tone="error">{error}</Alert> : null}

          <div className="space-y-2">
            <Button size="lg" className="w-full" onClick={() => void startCameraAndModels()}>
              Iniciar cámara y calibración ({calibPointCount} puntos)
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setError(null);
                setStage("consent");
              }}
            >
              Volver
            </Button>
          </div>
        </ParticipantScreen>
      ) : null}

      {stage === "loading" ? (
        <ParticipantScreen>
          <ScreenHeader
            icon="eye"
            eyebrow="Preparando cámara"
            title={studyName}
            lead="Descargando modelos de seguimiento ocular y activando la cámara web."
          />
          <div ref={videoPreviewRef} data-testid="camera-loading-preview" />
          <Card className="space-y-2">
            <p className="text-sm font-medium text-heading" role="status">
              {LOADING_LABELS[loadingStep]}
            </p>
            <p className="text-xs text-muted">
              La primera carga puede tardar hasta 90 segundos.
            </p>
          </Card>
          <Button size="lg" disabled className="w-full">
            Cargando cámara y modelos…
          </Button>
        </ParticipantScreen>
      ) : null}

      {stage === "position" ? (
        <ParticipantScreen>
          <ScreenHeader
            icon="user"
            title="Acomódate frente a la cámara"
            lead="Tu cara debe verse completa y centrada, con buena luz de frente."
          />
          <p role="status" className="flex flex-wrap items-center gap-2 text-base">
            <StatusBadge tone={live.faceOk ? "success" : "warning"}>
              Cara detectada: {live.faceOk ? "sí" : "no"}
            </StatusBadge>
            <span className="text-sm text-muted">
              {!live.faceOk
                ? "Coloca tu rostro frente a la cámara."
                : live.slow
                  ? "Señal lenta: cierra otras pestañas o busca más luz."
                  : live.gazeOk
                    ? "Señal estable."
                    : "Buscando tu mirada…"}
            </span>
          </p>
          <Callout
            icon={lightingStatus === "good" ? "check" : "alert"}
            title={lightingStatus === "good" ? "Iluminación revisada" : "Revisa tu iluminación"}
          >
            <p role="status">{LIGHTING_MESSAGES[lightingStatus]}</p>
          </Callout>
          <div ref={videoPreviewRef} data-testid="camera-preview" />
          {error ? <Alert tone="error">{error}</Alert> : null}
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={startCalibration}
              disabled={!live.gazeOk || lightingStatus !== "good"}
            >
              Comenzar calibración ({calibPointCount} puntos)
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                teardown();
                setLive({ fps: 0, validFps: 0, faceOk: false, gazeOk: false, slow: false });
                setStage("screen");
              }}
            >
              Volver a iniciar cámara
            </Button>
          </div>
        </ParticipantScreen>
      ) : null}

      {stage === "calibration" && calibPoints[calibIndex] ? (
        <div className="fixed inset-0 z-50 touch-manipulation bg-background select-none">
          <p className="absolute top-4 right-0 left-0 px-4 text-center text-sm text-muted" role="status">
            {reviewingCalibration ? "Revisión selectiva" : "Calibración"} · Punto {calibIndex + 1} de{" "}
            {calibPoints.length}. Mira el punto y, cuando se rellene, tócalo o haz clic sin dejar de mirarlo.
            {dotSampling ? " Registrando mirada… sigue mirando el punto." : ""}
          </p>
          {error ? (
            <p role="alert" className="absolute right-4 bottom-4 left-4 text-center text-sm text-danger">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            aria-label={`Punto de calibración ${calibIndex + 1}`}
            data-calib-dot={dotActive ? "" : undefined}
            disabled={!dotActive}
            onClick={() => void onCalibrationDot()}
            className={`absolute size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 transition-colors motion-reduce:transition-none ${
              dotActive || dotSampling
                ? "border-heading bg-primary"
                : "border-border bg-transparent"
            }`}
            style={{ left: calibPoints[calibIndex].x, top: calibPoints[calibIndex].y }}
          />
          <button
            type="button"
            aria-label="Ajustar posición"
            className="absolute top-3 right-3 z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface text-base text-heading"
            onClick={() => {
              runIdRef.current++;
              calibrationFitRef.current = null;
              setStage("position");
            }}
          >
            ×
          </button>
        </div>
      ) : null}

      {stage === "countdown" ? (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background px-6 text-center select-none">
          <p className="text-lg font-medium text-heading">Comprobemos la precisión</p>
          <p className="max-w-sm text-sm text-muted">
            Ahora solo mira cada punto que aparezca, <strong>sin tocar la pantalla</strong>.
          </p>
          <p className="font-display text-5xl font-semibold text-heading" role="status">
            {Math.max(countdown, 0)}
          </p>
        </div>
      ) : null}

      {stage === "validation" && valTargets[valIndex] ? (
        <div className="fixed inset-0 z-50 bg-background select-none">
          <p className="absolute top-4 right-0 left-0 px-4 text-center text-xs text-muted" role="status">
            Objetivo de validación {valIndex + 1} de {valTargets.length}. Solo mira el punto.
          </p>
          <div
            aria-hidden="true"
            data-testid="validation-target"
            className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-heading bg-primary"
            style={{ left: valTargets[valIndex].x, top: valTargets[valIndex].y }}
          />
        </div>
      ) : null}

      {stage === "calib_results" && validationResult ? (
        <ParticipantScreen>
          {validationResult.passed ? (
            <ScreenHeader
              icon="check"
              title="Calibración validada"
              lead="La precisión alcanzó el criterio de la prueba. Ya puedes comenzar el recorrido web."
            />
          ) : (
            <ScreenHeader
              icon="alert"
              title="Calibración con precisión insuficiente"
              lead="Revisa el detalle y vuelve a calibrar para obtener mejores mapas de atención."
            />
          )}

          <Card className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted">Error mediano</p>
              <p className="font-semibold tabular-nums">
                {validationResult.medianErrorDeg !== null
                  ? `${validationResult.medianErrorDeg.toFixed(1)}°`
                  : "sin dato"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Cobertura</p>
              <p className="font-semibold tabular-nums">
                {Math.round(validationResult.coverage * 100)} %
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Lecturas / s</p>
              <p className="font-semibold tabular-nums">{validationResult.fps.toFixed(1)} FPS</p>
            </div>
          </Card>

          {!validationResult.passed ? (
            <Callout icon="alert" title="Motivos">
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {validationResult.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Callout>
          ) : null}

          {error ? <Alert tone="error">{error}</Alert> : null}

          <div className="flex flex-wrap gap-3">
            {validationResult.passed ? (
              <Button
                size="lg"
                disabled={busySession}
                onClick={() => void beginStudySteps(false)}
              >
                {busySession ? "Iniciando recorrido…" : "Comenzar recorrido web"}
              </Button>
            ) : null}
            <Button
              size="lg"
              variant={validationResult.passed ? "secondary" : "primary"}
              disabled={busySession}
              onClick={() => {
                setLightingStatus("checking");
                setStage("position");
              }}
            >
              Recalibrar
            </Button>
            {!validationResult.passed && failedAttempts >= 1 ? (
              <Button
                size="lg"
                variant="secondary"
                disabled={busySession}
                onClick={() => void beginStudySteps(true)}
              >
                Continuar con precisión limitada
              </Button>
            ) : null}
          </div>
        </ParticipantScreen>
      ) : null}

      {stage === "running" && step ? (
        <div
          ref={stimulusRef}
          className="mx-auto max-w-4xl space-y-6 p-4 pb-24"
          onClick={(e) => {
            const vw = Math.max(window.innerWidth, 100);
            const vh = Math.max(window.innerHeight, 100);
            const docEl = document.documentElement;
            const docW = Math.max(docEl.scrollWidth || vw, vw);
            const docH = Math.max(docEl.scrollHeight || vh, vh);
            const nx = clamp01(e.clientX / vw);
            const ny = clamp01(e.clientY / vh);
            samplesRef.current.push({
              t: Math.max(0, Math.round(Date.now() - startedAtRef.current)),
              x: nx,
              y: ny,
              scrollX: Math.max(0, Math.round(window.scrollX || 0)),
              scrollY: Math.max(0, Math.round(window.scrollY || 0)),
              vw,
              vh,
              docW,
              docH,
              stepId: step.id,
              kind: "click",
            });
            if (step.advanceOn === "hotspot" && step.hotspot && stimulusRef.current) {
              const rect = stimulusRef.current.getBoundingClientRect();
              const rx = (e.clientX - rect.left) / Math.max(rect.width, 1);
              const ry = (e.clientY - rect.top) / Math.max(rect.height, 1);
              const h = step.hotspot;
              if (rx >= h.x && rx <= h.x + h.w && ry >= h.y && ry <= h.y + h.h) {
                void advance("hotspot");
              }
            }
          }}
        >
          <Card className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 border-primary/40 shadow-md">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase text-muted">
                  Paso {stepIndex + 1} de {config.steps.length} · {step.title}
                </p>
                <StatusBadge tone={live.faceOk ? "success" : "warning"}>
                  {live.faceOk ? "Mirada calibrada activa" : "Rostro no detectado"}
                </StatusBadge>
              </div>
              <p className="text-sm">{step.instruction}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setLightingStatus("checking");
                  setStage("position");
                }}
              >
                Recalibrar
              </Button>
              <Button type="button" onClick={() => void advance("manual")}>
                {stepIndex + 1 >= config.steps.length ? "Finalizar" : "Siguiente paso"}
              </Button>
            </div>
          </Card>

          <Card className="min-h-[1200px] space-y-4 text-sm text-muted">
            <p className="font-medium text-heading">Sitio evaluado: {config.targetUrl}</p>
            <p>
              {config.mode === "live_snippet"
                ? "Vista previa en Aesteros: en producción, el participante navega el sitio real con el snippet instalado en <head> y calibración integrada."
                : "Desplázate verticalmente para explorar el contenido de este paso mientras tu mirada calibrada se registra con compensación de scroll. Pulsa Siguiente paso al terminar la tarea."}
            </p>
            <div className="grid gap-4 pt-6 sm:grid-cols-2">
              <div className="rounded-lg border border-dashed border-border p-4">
                <p className="font-medium text-heading">Zona superior (above the fold)</p>
                <p className="mt-1 text-xs">
                  Área inicial visible sin desplazamiento vertical.
                </p>
              </div>
              <div className="rounded-lg border border-dashed border-border p-4">
                <p className="font-medium text-heading">Llamado a la acción / navegación</p>
                <p className="mt-1 text-xs">
                  Explora libremente según la instrucción del paso actual.
                </p>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {stage === "saving" ? (
        <StatusScreen icon="refresh" title="Guardando recorrido web…" role="status">
          <p className="text-muted">Espera un momento mientras cerramos la sesión.</p>
        </StatusScreen>
      ) : null}
    </>
  );
}

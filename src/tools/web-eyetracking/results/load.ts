import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { StudyRow, WebEyetrackingRunRow } from "@/lib/db/types";
import { webEyetrackingConfigSchema, type WebEyetrackingConfig } from "../config";
import {
  webCalibrationValidationSchema,
  type WebCalibrationValidation,
} from "../engine/calibration";
import { stepEventSchema, type WebStepEvent } from "../engine/metrics";
import { rawWebGazeSampleSchema, type RawWebGazeSample } from "../engine/normalize";

export interface WebEyetrackingSessionRow {
  id: string;
  participant_ref: string;
  status: "started" | "completed" | "abandoned";
  device_type: "desktop" | "mobile" | "tablet" | "unknown";
  screen_width: number | null;
  screen_height: number | null;
  duplicate_flag: boolean;
  excluded: boolean;
  excluded_reason: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface WebEyetrackingSessionView {
  session: WebEyetrackingSessionRow;
  mode: "live_snippet" | "no_code_captures";
  validation: WebCalibrationValidation | null;
  stepEvents: WebStepEvent[];
  samples: RawWebGazeSample[];
  gazeCount: number;
  clickCount: number;
  completedSteps: number;
  isValidCalibration: boolean;
  createdAt: string;
}

export interface LoadedWebEyetrackingData {
  study: StudyRow;
  config: WebEyetrackingConfig;
  projectName: string | null;
  sessions: WebEyetrackingSessionView[];
}

export async function loadWebEyetrackingStudyData(
  supabase: SupabaseClient,
  studyId: string,
): Promise<LoadedWebEyetrackingData> {
  const { data: study } = await supabase
    .from("studies")
    .select("*")
    .eq("id", studyId)
    .eq("tool_type", "web_eyetracking")
    .maybeSingle<StudyRow>();
  if (!study) notFound();

  const parsedConfig = webEyetrackingConfigSchema.safeParse(study.config);
  if (!parsedConfig.success) {
    throw new Error("La configuración guardada del estudio no es válida");
  }

  const [{ data: project }, { data: sessionRows }, { data: runRows }] = await Promise.all([
    supabase
      .from("projects")
      .select("name")
      .eq("id", study.project_id)
      .maybeSingle<{ name: string }>(),
    supabase
      .from("sessions")
      .select(
        "id, participant_ref, status, device_type, screen_width, screen_height, duplicate_flag, excluded, excluded_reason, started_at, completed_at",
      )
      .eq("study_id", studyId)
      .order("started_at", { ascending: false })
      .limit(200)
      .returns<WebEyetrackingSessionRow[]>(),
    supabase
      .from("web_eyetracking_runs")
      .select("session_id, study_id, mode, validation, step_events, samples, summary, created_at")
      .eq("study_id", studyId)
      .order("created_at", { ascending: false })
      .limit(200)
      .returns<WebEyetrackingRunRow[]>(),
  ]);

  const runBySession = new Map((runRows ?? []).map((r) => [r.session_id, r]));

  const sessions: WebEyetrackingSessionView[] = (sessionRows ?? []).map((session) => {
    const run = runBySession.get(session.id);
    const valParsed = run
      ? webCalibrationValidationSchema.safeParse(run.validation)
      : null;
    const validation = valParsed?.success ? valParsed.data : null;

    const stepEvents: WebStepEvent[] =
      run && Array.isArray(run.step_events)
        ? run.step_events.flatMap((e) => {
            const p = stepEventSchema.safeParse(e);
            return p.success ? [p.data] : [];
          })
        : [];
    const samples: RawWebGazeSample[] =
      run && Array.isArray(run.samples)
        ? run.samples.flatMap((s) => {
            const p = rawWebGazeSampleSchema.safeParse(s);
            return p.success ? [p.data] : [];
          })
        : [];

    const gazeCount = samples.filter((s) => s.kind === "gaze").length;
    const clickCount = samples.filter((s) => s.kind === "click").length;
    const completedSteps = stepEvents.filter((e) => e.completed).length;
    const isValidCalibration = Boolean(
      validation && validation.passed && validation.measurementStatus !== "limited",
    );

    return {
      session,
      mode: run?.mode ?? parsedConfig.data.mode,
      validation,
      stepEvents,
      samples,
      gazeCount,
      clickCount,
      completedSteps,
      isValidCalibration,
      createdAt: run?.created_at ?? session.started_at,
    };
  });

  return {
    study,
    config: parsedConfig.data,
    projectName: project?.name ?? null,
    sessions,
  };
}

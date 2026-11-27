import { z } from "zod";
import { calibrationGrid, validationTargets, type Point } from "@/lab/eyetracking/metrics";

/**
 * Cuadrícula de calibración para Eyetracking Web según la cantidad configurada (5 o 9 puntos).
 * En 5 puntos cubre las 4 esquinas y el centro; en 9 puntos reutiliza `calibrationGrid`.
 */
export function webCalibrationGrid(points: 5 | 9, width: number, height: number): Point[] {
  if (points === 9) return calibrationGrid(width, height);
  const fractions: [number, number][] = [
    [0.1, 0.1],
    [0.9, 0.9],
    [0.9, 0.1],
    [0.1, 0.9],
    [0.5, 0.5],
  ];
  return fractions.map(([fx, fy]) => ({ x: fx * width, y: fy * height }));
}

/**
 * Objetivos independientes de validación tras calibrar.
 * Para 5 puntos usa 4 objetivos interiores; para 9 puntos reutiliza los 8 de `validationTargets`.
 */
export function webValidationTargets(points: 5 | 9, width: number, height: number): Point[] {
  if (points === 9) return validationTargets(width, height);
  const fractions: [number, number][] = [
    [0.3, 0.3],
    [0.7, 0.7],
    [0.7, 0.3],
    [0.3, 0.7],
  ];
  return fractions.map(([fx, fy]) => ({ x: fx * width, y: fy * height }));
}

export const webCalibrationValidationSchema = z.object({
  passed: z.boolean(),
  measurementStatus: z.enum(["validated", "limited", "unvalidated"]).default("validated"),
  points: z.union([z.literal(5), z.literal(9)]).default(9),
  medianErrorDeg: z.number().nullable().default(null),
  medianErrorPx: z.number().nullable().default(null),
  coverage: z.number().min(0).max(1).default(0),
  fps: z.number().min(0).default(0),
  validRatio: z.number().min(0).max(1).default(0),
  reasons: z.array(z.string()).default([]),
  engineId: z.string().default("unknown"),
});

export type WebCalibrationValidation = z.infer<typeof webCalibrationValidationSchema>;

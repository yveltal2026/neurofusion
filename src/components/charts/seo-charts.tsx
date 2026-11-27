"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AesterosChartPatterns, ChartFrame } from "./chart-frame";

const AXIS = { fontSize: 12, fill: "var(--muted)" } as const;
const GRID = { stroke: "var(--border)", strokeOpacity: 0.45, strokeDasharray: "3 3" } as const;
const TIP = {
  backgroundColor: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: "10px",
  color: "var(--foreground)",
  fontSize: "12px",
} as const;

export function CategoryScoreChart({ rows }: { rows: { label: string; score: number }[] }) {
  return (
    <ChartFrame
      title="Puntuación por categoría SEO"
      evidence="modeled"
      sampleLabel={`${rows.length} categorías`}
      method="Heurística Aesteros 0–100 (contorno discontinuo = modelado)"
      exportFilename="seo-categorias"
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 20, left: 8, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="seo-cat" />
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={AXIS} />
            <YAxis type="category" dataKey="label" width={130} tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [`${v ?? 0} / 100`, "Índice SEO"]} />
            <Bar
              dataKey="score"
              fill="url(#aesteros-pattern-modeled)"
              stroke="var(--chart-2)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              radius={[0, 6, 6, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

export function ScoreTrendChart({ rows }: { rows: { label: string; score: number }[] }) {
  return (
    <ChartFrame
      title="Evolución del índice SEO"
      evidence="modeled"
      sampleLabel={`${rows.length} auditorías`}
      method="Índice heurístico histórico (línea discontinua = modelado)"
      exportFilename="seo-tendencia"
    >
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="seo-trend" />
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" tick={AXIS} />
            <YAxis domain={[0, 100]} tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [`${v ?? 0} / 100`, "Índice SEO"]} />
            <Line
              type="monotone"
              dataKey="score"
              stroke="var(--chart-2)"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              dot={{ r: 4, fill: "var(--surface)", stroke: "var(--chart-2)", strokeWidth: 2 }}
              activeDot={{ r: 5.5, fill: "var(--chart-2)" }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

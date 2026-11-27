"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HistogramBin } from "@/tools/variants/results/aggregate";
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

export function VariantHistogram({
  rows,
  unitLabel,
}: {
  rows: HistogramBin[];
  unitLabel: string;
}) {
  const total = rows.reduce((s, r) => s + r.count, 0);
  return (
    <ChartFrame
      title={`Distribución (${unitLabel})`}
      evidence="measured"
      sampleLabel={`n = ${total}`}
      method="Sesiones válidas incluidas"
      exportFilename="variantes-histograma"
    >
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="var-hist" />
            <CartesianGrid {...GRID} vertical={false} />
            <XAxis dataKey="label" tick={AXIS} />
            <YAxis allowDecimals={false} tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [v ?? 0, "Participantes"]} />
            <Bar
              dataKey="count"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

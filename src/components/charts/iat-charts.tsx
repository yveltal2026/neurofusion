"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ConcordanceRow, DirectionRow, HistogramRow, MeanDRow } from "@/tools/iat/analysis/charts";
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

export function MeanDChart({ rows }: { rows: MeanDRow[] }) {
  const totalN = rows.reduce((max, r) => Math.max(max, r.n), 0);
  return (
    <ChartFrame
      title="Efecto implícito medio (D-score)"
      evidence="measured"
      sampleLabel={totalN ? `n = ${totalN}` : undefined}
      method="Media por dimensión con IC 95 %"
      exportFilename="iat-mean-d"
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="iat-d" />
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" domain={[-1.5, 1.5]} tick={AXIS} />
            <YAxis type="category" dataKey="label" width={130} tick={AXIS} />
            <Tooltip
              contentStyle={TIP}
              formatter={(v) => [Number(v ?? 0).toFixed(2), "D-score medio"]}
            />
            <ReferenceLine x={0} stroke="var(--foreground)" strokeOpacity={0.55} />
            <Bar dataKey="mean" radius={[4, 4, 4, 4]} isAnimationActive={false}>
              {rows.map((row) => (
                <Cell
                  key={row.label}
                  fill={row.mean >= 0 ? "var(--chart-1)" : "var(--chart-2)"}
                />
              ))}
              <ErrorBar dataKey="error" width={4} strokeWidth={1.6} stroke="var(--chart-4)" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

export function HistogramChart({ title, rows }: { title: string; rows: HistogramRow[] }) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return (
    <ChartFrame
      title={title}
      evidence="measured"
      sampleLabel={`n = ${total}`}
      method="Distribución de D-score individual"
      exportFilename="iat-histograma"
    >
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="iat-hist" />
            <CartesianGrid {...GRID} vertical={false} />
            <XAxis dataKey="range" tick={AXIS} />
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

export function DirectionChart({
  rows,
  labelA,
  labelB,
}: {
  rows: DirectionRow[];
  labelA: string;
  labelB: string;
}) {
  const totalN = rows.reduce((max, r) => Math.max(max, r.n), 0);
  return (
    <ChartFrame
      title="Dirección de las asociaciones"
      evidence="measured"
      sampleLabel={totalN ? `n = ${totalN}` : undefined}
      method="Proporción de participantes según preferencia implícita"
      exportFilename="iat-direccion"
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="iat-dir" />
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" domain={[0, 100]} unit=" %" tick={AXIS} />
            <YAxis type="category" dataKey="label" width={130} tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [`${v ?? 0} %`, "Participantes"]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="A" stackId="dir" name={labelA} fill="var(--chart-1)" isAnimationActive={false} />
            <Bar dataKey="none" stackId="dir" name="Sin preferencia" fill="var(--chart-4)" isAnimationActive={false} />
            <Bar dataKey="B" stackId="dir" name={labelB} fill="var(--chart-2)" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

export function ConcordanceChart({ rows }: { rows: ConcordanceRow[] }) {
  const totalN = rows.reduce((max, r) => Math.max(max, r.n), 0);
  return (
    <ChartFrame
      title="Concordancia implícito vs. explícito"
      evidence="measured"
      sampleLabel={totalN ? `n = ${totalN}` : undefined}
      method="Coincidencia entre D-score y respuesta declarada"
      exportFilename="iat-concordancia"
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="iat-conc" />
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" domain={[0, 100]} unit=" %" tick={AXIS} />
            <YAxis type="category" dataKey="label" width={130} tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [`${v ?? 0} %`, "Participantes"]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="consistent" stackId="conc" name="Consistente" fill="var(--chart-1)" isAnimationActive={false} />
            <Bar dataKey="partial" stackId="conc" name="Parcial" fill="var(--chart-2)" isAnimationActive={false} />
            <Bar dataKey="dissonant" stackId="conc" name="Discrepante" fill="var(--chart-3)" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

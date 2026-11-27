"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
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

const MODELED_COLORS = [
  { fill: "url(#aesteros-pattern-modeled)", stroke: "var(--chart-2)" },
  { fill: "url(#aesteros-pattern-modeled-ink)", stroke: "var(--chart-1)" },
] as const;

export function IfdChart({
  rows,
}: {
  rows: { site: string; ifd: number; reading: string; colorIndex: number }[];
}) {
  return (
    <ChartFrame
      title="Índice de Fricción Digital (IFD)"
      evidence="modeled"
      subtitle="Menor valor = menor fricción estimada"
      sampleLabel={`${rows.length} ${rows.length === 1 ? "pieza" : "piezas"}`}
      method="Rúbrica heurística 0–100 (contorno discontinuo = modelado)"
      exportFilename="ifd-modelado"
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="ifd" />
            <CartesianGrid {...GRID} vertical={false} />
            <XAxis dataKey="site" tick={AXIS} />
            <YAxis domain={[0, 100]} tick={AXIS} />
            <Tooltip
              contentStyle={TIP}
              formatter={(value) => [`${value ?? 0} pts`, "IFD estimado"]}
            />
            <Bar dataKey="ifd" radius={[6, 6, 0, 0]} isAnimationActive={false} strokeWidth={1.5} strokeDasharray="4 3">
              {rows.map((r) => {
                const pair = MODELED_COLORS[r.colorIndex % MODELED_COLORS.length];
                return (
                  <Cell
                    key={r.site}
                    fill={pair.fill}
                    stroke={pair.stroke}
                    strokeDasharray="4 3"
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

export function TaskSuccessChart({
  rows,
  sites,
}: {
  rows: Record<string, string | number>[];
  sites: { name: string; colorIndex: number }[];
}) {
  return (
    <ChartFrame
      title="Tasa estimada de éxito por tarea"
      evidence="modeled"
      sampleLabel={`${rows.length} ${rows.length === 1 ? "tarea" : "tareas"}`}
      method="Rúbrica por flujo"
      exportFilename="exito-tareas-modelado"
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="task-success" />
            <CartesianGrid {...GRID} vertical={false} />
            <XAxis dataKey="task" tick={AXIS} />
            <YAxis domain={[0, 100]} unit=" %" tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [`${v ?? 0} %`, "Éxito estimado"]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {sites.map((site) => {
              const pair = MODELED_COLORS[site.colorIndex % MODELED_COLORS.length];
              return (
                <Bar
                  key={site.name}
                  dataKey={site.name}
                  fill={pair.fill}
                  stroke={pair.stroke}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={false}
                />
              );
            })}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

export function SensitivityChart({
  rows,
  title,
}: {
  rows: { label: string; down: number; up: number }[];
  title: string;
}) {
  return (
    <ChartFrame
      title={title}
      evidence="modeled"
      sampleLabel={`${rows.length} factores`}
      method="Variación ±1 punto por criterio sobre el IFD"
      exportFilename="sensibilidad-ifd"
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 20, left: 16, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="sens" />
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" tick={AXIS} />
            <YAxis type="category" dataKey="label" width={130} tick={AXIS} />
            <Tooltip contentStyle={TIP} />
            <ReferenceLine x={0} stroke="var(--foreground)" strokeOpacity={0.5} />
            <Bar
              dataKey="down"
              name="Mejora (-1)"
              fill="url(#aesteros-pattern-modeled)"
              stroke="var(--chart-2)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              isAnimationActive={false}
            />
            <Bar
              dataKey="up"
              name="Deterioro (+1)"
              fill="url(#aesteros-pattern-modeled-ink)"
              stroke="var(--chart-1)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

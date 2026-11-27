"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GgPoint, VwCurvePoint } from "@/tools/survey/engine/price";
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

/**
 * Van Westendorp (regla §09): cuatro curvas diferenciadas por patrón de trazo + color Aesteros
 * (sólida, trazo largo, punteada, trazo-punto) para ser legibles incluso en monocromo.
 */
export function VwChart({
  curves,
  optimal,
  currency,
}: {
  curves: VwCurvePoint[];
  optimal: number | null;
  currency: string;
}) {
  return (
    <ChartFrame
      title="Sensibilidad al precio (Van Westendorp)"
      evidence="measured"
      subtitle={`Precios en ${currency}`}
      method="4 curvas con trazos distintos"
      exportFilename="precio-van-westendorp"
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={curves} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="vw" />
            <CartesianGrid {...GRID} />
            <XAxis dataKey="price" tick={AXIS} />
            <YAxis domain={[0, 100]} unit=" %" tick={AXIS} />
            <Tooltip contentStyle={TIP} formatter={(v) => [`${v ?? 0} %`]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {optimal !== null ? (
              <ReferenceLine
                x={optimal}
                stroke="var(--chart-2)"
                strokeWidth={2}
                strokeDasharray="4 2"
                label={{ value: `Óptimo ${optimal}`, fill: "var(--heading)", fontSize: 11 }}
              />
            ) : null}
            <Line
              type="monotone"
              dataKey="tooCheap"
              name="Muy barato"
              stroke="var(--chart-4)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="notCheap"
              name="No es barato"
              stroke="var(--chart-1)"
              strokeWidth={2.2}
              strokeDasharray="8 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="notExpensive"
              name="No es caro"
              stroke="var(--chart-2)"
              strokeWidth={2.2}
              strokeDasharray="3 3"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="tooExpensive"
              name="Demasiado caro"
              stroke="var(--chart-3)"
              strokeWidth={2.2}
              strokeDasharray="10 4 2 4"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

/**
 * Gabor-Granger (regla §09): barras de intención de compra (%) combinadas con línea discontinua
 * de ingreso esperado por participante.
 */
export function GgChart({ points, currency }: { points: GgPoint[]; currency: string }) {
  const rows = points.map((p) => ({
    price: p.price,
    sharePct: Math.round(p.share * 100),
    revenue: Number(p.revenue.toFixed(2)),
    n: p.n,
  }));
  const maxN = points.reduce((m, p) => Math.max(m, p.n), 0);
  return (
    <ChartFrame
      title="Elasticidad de precio (Gabor-Granger)"
      evidence="measured"
      subtitle={`Precios en ${currency}`}
      sampleLabel={maxN ? `n = ${maxN}` : undefined}
      method="Barras = % compra · Línea discontinua = ingreso esperado"
      exportFilename="precio-gabor-granger"
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
            <AesterosChartPatterns idPrefix="gg" />
            <CartesianGrid {...GRID} vertical={false} />
            <XAxis dataKey="price" tick={AXIS} />
            <YAxis yAxisId="share" domain={[0, 100]} unit=" %" tick={AXIS} />
            <YAxis yAxisId="rev" orientation="right" tick={AXIS} />
            <Tooltip contentStyle={TIP} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              yAxisId="share"
              dataKey="sharePct"
              name="Intención de compra (%)"
              fill="var(--chart-1)"
              radius={[5, 5, 0, 0]}
              isAnimationActive={false}
            />
            <Line
              yAxisId="rev"
              type="monotone"
              dataKey="revenue"
              name={`Ingreso esperado (${currency})`}
              stroke="var(--chart-2)"
              strokeWidth={2.5}
              strokeDasharray="6 3"
              dot={{ r: 3.5, fill: "var(--chart-2)" }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

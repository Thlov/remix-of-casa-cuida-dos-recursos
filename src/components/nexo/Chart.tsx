import { useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { buildSeries, type Period, type Point } from "@/lib/history";
import { MODULE_META, type ModuleKey } from "@/lib/format";
import { useNexo } from "@/store/nexo";

export function ConsumptionChart({
  module,
  period = "daily",
  onAlert,
  data,
}: {
  module: ModuleKey;
  period?: Period;
  onAlert?: (id: string) => void;
  data?: Point[];
}) {
  const baseline = useNexo((s) => s.baseline);
  const points = useMemo(
    () => data ?? buildSeries(module, period, baseline),
    [module, period, baseline, data],
  );
  return (
    <div
      className="h-44 w-full"
      role="img"
      aria-label={`Gráfico de ${MODULE_META[module].short}: consumo real comparado ao padrão da casa, período ${period === "daily" ? "diário" : period === "weekly" ? "semanal" : "mensal"}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 10, right: 8, left: -26, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={32}
          />
          <YAxis
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value, name) => [
              Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 2 }),
              name,
            ]}
          />
          <Area
            type="monotone"
            dataKey="real"
            name="Seu consumo"
            stroke={MODULE_META[module].colorVar}
            fill={MODULE_META[module].colorVar}
            fillOpacity={0.12}
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="baseline"
            name="Padrão da casa"
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
          {points
            .filter((p) => p.alert && p.real !== null)
            .map((p) => (
              <ReferenceDot
                key={p.alert}
                x={p.label}
                y={p.real ?? 0}
                r={6}
                fill="var(--power)"
                stroke="var(--background)"
                onClick={() => {
                  if (p.alert) onAlert?.(p.alert);
                }}
                className="cursor-pointer"
              />
            ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

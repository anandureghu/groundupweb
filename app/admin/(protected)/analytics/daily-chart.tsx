"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { AnalyticsChartPoint } from "@/lib/admin/analytics";

function formatDateTick(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

export function AnalyticsDailyChart({
  data,
  valueLabel,
  formatValue,
}: {
  data: AnalyticsChartPoint[];
  valueLabel: string;
  formatValue?: (value: number) => string;
}) {
  if (data.every((point) => point.value === 0)) {
    return <p className="text-sm text-zinc-500">Nothing in the last 30 days.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDateTick}
            tick={{ fontSize: 12 }}
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            width={56}
            tickFormatter={(value) =>
              formatValue ? formatValue(Number(value)) : String(value)
            }
          />
          <Tooltip
            labelFormatter={(value) => formatDateTick(String(value))}
            formatter={(value) => [
              formatValue ? formatValue(Number(value)) : String(value),
              valueLabel,
            ]}
          />
          <Bar dataKey="value" name={valueLabel} fill="#18181b" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

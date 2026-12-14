"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export type Slice = { label: string; value: number; color: string };

/** Ringdiagram met totaal in het midden. */
export function Donut({ data, centerLabel }: { data: Slice[]; centerLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="label" innerRadius="68%" outerRadius="92%" paddingAngle={data.length > 1 ? 3 : 0} cornerRadius={6} stroke="none" animationDuration={700}>
            {data.map((d) => <Cell key={d.label} fill={d.color} />)}
          </Pie>
          <Tooltip contentStyle={{ background: "rgba(30,26,52,.9)", border: "1px solid #c4b0ff33", borderRadius: 12, fontSize: 12, color: "#f4f2f9" }} itemStyle={{ color: "#f4f2f9" }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div><p className="tabular text-2xl font-semibold">{total}</p><p className="text-[11px] text-faint">{centerLabel}</p></div>
      </div>
    </div>
  );
}

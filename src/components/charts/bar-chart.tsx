"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

export type BarPoint = { label: string; value: number };

/**
 * Staafgrafiek in Vantage-stijl: gedempte staven, de hoogste in accentblauw.
 * Wordt alleen gerenderd met echte data; zonder data toont de kaart een lege staat.
 */
export function VantageBarChart({ data, format = (v) => String(v), height = 220 }: {
  data: BarPoint[]; format?: (v: number) => string; height?: number;
}) {
  const max = Math.max(...data.map((d) => d.value));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 0, left: -12, bottom: 0 }} barCategoryGap="28%">
        <defs>
          <linearGradient id="bar-hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fb5ff" /><stop offset=".45" stopColor="#3676f6" /><stop offset="1" stopColor="#1f4fb8" /></linearGradient>
          <linearGradient id="bar-lo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3a4d" /><stop offset="1" stopColor="#23232e" /></linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#ffffff0d" strokeDasharray="4 6" />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#6d6b7d", fontSize: 11 }} dy={6} />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#6d6b7d", fontSize: 11 }} tickFormatter={format} width={56} />
        <Tooltip
          cursor={{ fill: "#ffffff08", radius: 10 }}
          contentStyle={{ background: "rgba(30,30,40,.85)", backdropFilter: "blur(10px)", border: "1px solid #ffffff1f", borderRadius: 12, fontSize: 12, color: "#f4f2f9", boxShadow: "0 12px 32px -12px #000" }}
          labelStyle={{ color: "#a09eb0" }}
          formatter={(v) => [format(Number(v)), ""]}
          separator=""
        />
        <Bar dataKey="value" radius={[10, 10, 10, 10]} animationDuration={500}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.value === max && max > 0 ? "url(#bar-hi)" : "url(#bar-lo)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

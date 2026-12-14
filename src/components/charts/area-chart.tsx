"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type AreaPoint = { label: string; value: number };

/** Vlakgrafiek met paars verloop, zoals in het voorbeeld: vloeiende lijn, stippellijn bij hover. */
export function VantageAreaChart({ data, format = (v) => String(v), height = 220 }: {
  data: AreaPoint[]; format?: (v: number) => string; height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a78bfa" stopOpacity=".55" />
            <stop offset=".6" stopColor="#7c5cff" stopOpacity=".18" />
            <stop offset="1" stopColor="#7c5cff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="area-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6ea0ff" /><stop offset=".5" stopColor="#a78bfa" /><stop offset="1" stopColor="#c4b0ff" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#ffffff0d" strokeDasharray="4 6" />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#6d6b7d", fontSize: 11 }} dy={6} interval="preserveStartEnd" minTickGap={14} />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#6d6b7d", fontSize: 11 }} tickFormatter={format} width={58} />
        <Tooltip
          cursor={{ stroke: "#c4b0ff", strokeDasharray: "3 4", strokeOpacity: 0.7 }}
          contentStyle={{ background: "rgba(30,26,52,.9)", backdropFilter: "blur(10px)", border: "1px solid #c4b0ff33", borderRadius: 12, fontSize: 12, color: "#f4f2f9", boxShadow: "0 12px 32px -12px #000" }}
          labelStyle={{ color: "#a09eb0" }} formatter={(v) => [format(Number(v)), ""]} separator=""
        />
        <Area type="monotone" dataKey="value" stroke="url(#area-line)" strokeWidth={2.5} fill="url(#area-fill)"
          activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2, fill: "#8b5cf6" }} animationDuration={700} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

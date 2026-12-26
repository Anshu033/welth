"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { categoryName, formatMoney } from "@/lib/format";

export const CHART_COLORS = ["#E9AD57", "#F5C982", "#A7A29A", "#E08A4A", "#6B645A"];

export const tooltipStyle = {
  contentStyle: { background: "#2B2B2B", border: "1px solid #37332D", borderRadius: 8, fontSize: 12 },
  itemStyle: { color: "#F5F3EF" },
  labelStyle: { color: "#A7A29A" },
  cursor: { fill: "#2B2B2B" },
};

export const axisTick = { fill: "#A7A29A", fontSize: 11 };
export const compact = (v) => `$${Intl.NumberFormat("en-US", { notation: "compact" }).format(v)}`;

export function CashflowChart({ data }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Income versus expenses for the last six months">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={4}>
          <CartesianGrid stroke="#37332D" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} tickFormatter={compact} />
          <Tooltip {...tooltipStyle} formatter={(v) => formatMoney(v)} />
          <Bar dataKey="income" name="Income" fill="#69C69A" radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey="expense" name="Expenses" fill="#E9AD57" radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BreakdownDonut({ data }) {
  const total = data.reduce((t, d) => t + d.amount, 0);
  const rows = data.slice(0, 4).map((d) => ({ name: categoryName(d.category), value: d.amount }));
  if (data.length > 4) {
    rows.push({ name: "Everything else", value: data.slice(4).reduce((t, d) => t + d.amount, 0) });
  }

  return (
    <>
      <div className="relative mx-auto h-40 w-40" role="img" aria-label="Expense breakdown by category">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" innerRadius={56} outerRadius={76} stroke="none" startAngle={90} endAngle={-270}>
              {rows.map((row, i) => <Cell key={row.name} fill={CHART_COLORS[i]} />)}
            </Pie>
            <Tooltip {...tooltipStyle} formatter={(v) => formatMoney(v)} wrapperStyle={{ zIndex: 10 }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-label-md text-muted-foreground">Spent</span>
          <span className="font-mono text-title-md">{compact(total)}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {rows.map((row, i) => (
          <li key={row.name} className="flex items-center justify-between gap-2 text-body-sm">
            <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CHART_COLORS[i] }} />
              <span className="truncate">{row.name}</span>
            </span>
            <span className="whitespace-nowrap font-mono">{formatMoney(row.value)} ({Math.round((row.value / total) * 100)}%)</span>
          </li>
        ))}
      </ul>
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisTick, compact, tooltipStyle } from "@/components/app/dashboard-charts";
import { EmptyState } from "@/components/app/primitives";
import { formatMoney, formatSigned } from "@/lib/format";
import { cn } from "@/lib/utils";

export function AccountChart({ transactions }) {
  // Open on the shortest period that actually has data, so older history isn't shown as blank.
  const [period, setPeriod] = useState(() => {
    const newest = Math.max(...transactions.map((t) => new Date(t.date).getTime()));
    const age = (Date.now() - newest) / 86400000;
    return ["30", "90", "180", "365"].find((days) => age < Number(days)) ?? "36500";
  });

  const data = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(period));
    const grouped = {};
    // Oldest first, so the groups come out in date order.
    [...transactions]
      .filter((t) => new Date(t.date) >= cutoff)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .forEach((t) => {
        const date = new Date(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric", ...(Number(period) > 180 && { year: "2-digit" }) });
        grouped[date] ??= { date, income: 0, expense: 0 };
        grouped[date][t.type === "INCOME" ? "income" : "expense"] += t.amount;
      });
    return Object.values(grouped);
  }, [transactions, period]);

  const income = data.reduce((s, d) => s + d.income, 0);
  const expense = data.reduce((s, d) => s + d.expense, 0);

  return (
    <div className="panel flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-title-lg">Transaction Overview</h3>
        <select aria-label="Chart period" className="control !w-auto !text-label-md" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="7">Last 7 days</option>
          <option value="30">Last month</option>
          <option value="90">Last 3 months</option>
          <option value="180">Last 6 months</option>
          <option value="365">Last year</option>
          <option value="36500">All time</option>
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Income", formatMoney(income), "text-positive"],
          ["Expenses", formatMoney(expense), "text-negative"],
          ["Net", formatSigned(income - expense), income >= expense ? "text-positive" : "text-negative"],
        ].map(([label, value, color]) => (
          <div key={label}>
            <p className="text-label-md text-muted-foreground">{label}</p>
            <p className={cn("break-all font-mono text-title-md", color)}>{value}</p>
          </div>
        ))}
      </div>
      {data.length === 0 ? <EmptyState title="No transactions in this period" /> : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid stroke="#37332D" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} tickFormatter={compact} />
              <Tooltip {...tooltipStyle} formatter={(v) => formatMoney(v)} />
              <Bar dataKey="income" name="Income" fill="#69C69A" radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Bar dataKey="expense" name="Expenses" fill="#E9AD57" radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

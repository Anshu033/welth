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

import { useMemo, useState } from "react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AccountChart({ transactions }) {
  const [period, setPeriod] = useState("30");

  const chartData = useMemo(() => {
    const days = parseInt(period);

    const filteredTransactions = transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.date);

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      return transactionDate >= cutoffDate;
    });

    const grouped = {};

    filteredTransactions.forEach((transaction) => {
      const date = new Date(transaction.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      if (!grouped[date]) {
        grouped[date] = {
          date,
          income: 0,
          expense: 0,
        };
      }

      if (transaction.type === "INCOME") {
        grouped[date].income += Number(transaction.amount);
      } else {
        grouped[date].expense += Number(transaction.amount);
      }
    });

    return Object.values(grouped).reverse();
  }, [transactions, period]);

  const totalIncome = chartData.reduce(
    (sum, item) => sum + item.income,
    0
  );

  const totalExpenses = chartData.reduce(
    (sum, item) => sum + item.expense,
    0
  );

  const net = totalIncome - totalExpenses;

  return (
    <Card className="!border !border-gray-300 !ring-0 !outline-none shadow-sm">
      <CardHeader className="p-6 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">
            Transaction Overview
          </CardTitle>

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-9 w-[145px] rounded-md border bg-background px-3 text-sm outline-none"
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last Month</option>
            <option value="90">Last 3 Months</option>
            <option value="180">Last 6 Months</option>
            <option value="365">Last Year</option>
          </select>
        </div>
      </CardHeader>

      <CardContent className="px-6 pb-6 pt-2">

        {/* Summary */}
        <div className="mb-6 grid grid-cols-3 text-center">
          <div>
            <p className="text-sm text-muted-foreground">
              Total Income
            </p>

            <p className="mt-1 text-xl font-bold text-green-500">
              ${totalIncome.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Total Expenses
            </p>

            <p className="mt-1 text-xl font-bold text-red-500">
              ${totalExpenses.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Net
            </p>

            <p
              className={`mt-1 text-xl font-bold ${
                net >= 0 ? "text-green-500" : "text-red-500"
              }`}
            >
              ${net.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{
                top: 5,
                right: 10,
                left: 0,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
              />

              <YAxis
                tick={{ fontSize: 12 }}
              />

              <Tooltip formatter={(value) =>[`$${value}`,undefined]} />

              <Bar
                dataKey="income"
                name="Income"
                fill="#5BC46A"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="expense"
                name="Expense"
                fill="#EF5350"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="mt-3 flex items-center justify-center gap-6">
          <div className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-sm bg-green-500" />
            <span>Income</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-sm bg-red-500" />
            <span>Expense</span>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
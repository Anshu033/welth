import { getFinanceData } from "@/lib/data";
import { categorySpend } from "@/lib/finance";
import { defaultCategories } from "@/data/categories";
import { BudgetBoard } from "@/components/app/budget-board";

export const metadata = { title: "Budgets" };

export default async function BudgetsPage({ searchParams }) {
  const { cap, amount } = await searchParams;
  const data = await getFinanceData();
  const { now } = data;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const validCap = defaultCategories.some((c) => c.id === cap && c.type === "EXPENSE");

  return (
    <BudgetBoard
      key={cap ?? "board"}
      budget={data.budget}
      spent={data.budgetSpent}
      caps={data.caps}
      capsReady={data.capsReady}
      spend={Object.fromEntries(categorySpend(data.budgetTransactions, now).map((c) => [c.category, c.amount]))}
      accountName={data.defaultAccount?.name}
      daysLeft={daysInMonth - now.getDate()}
      monthName={now.toLocaleString("en-US", { month: "long" })}
      preset={validCap ? { category: cap, amount: Number(amount) > 0 ? String(Math.round(Number(amount))) : "" } : null}
    />
  );
}

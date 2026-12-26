import { AppShell } from "@/components/app/app-shell";
import { getFinanceData } from "@/lib/data";
import { buildInsights, budgetStatus, categorySpend } from "@/lib/finance";
import { categoryName, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

function buildNotifications(data) {
  const items = [];
  if (data.budget) {
    const status = budgetStatus(data.budgetSpent, data.budget);
    if (status.key !== "ok") {
      items.push({
        id: "budget",
        href: "/budgets",
        title: status.key === "over" ? "Monthly budget exceeded" : "Monthly budget almost used",
        detail: `${status.percent.toFixed(0)}% of ${formatMoney(data.budget)} spent.`,
      });
    }
  }
  const spend = categorySpend(data.budgetTransactions, data.now);
  for (const cap of data.caps) {
    const spent = spend.find((s) => s.category === cap.category)?.amount ?? 0;
    if (spent > cap.amount) {
      items.push({
        id: cap.category,
        href: "/budgets",
        title: `${categoryName(cap.category)} is over its cap`,
        detail: `${formatMoney(spent - cap.amount)} over ${formatMoney(cap.amount)}.`,
      });
    }
  }
  const weekAhead = new Date(data.now.getTime() + 7 * 86400000);
  for (const t of data.transactions) {
    const next = t.nextRecurringDate && new Date(t.nextRecurringDate);
    if (t.isRecurring && next && next >= data.now && next <= weekAhead) {
      items.push({
        id: t.id,
        href: "/transactions",
        title: `Upcoming: ${t.description || categoryName(t.category)}`,
        detail: `${formatMoney(t.amount)} on ${next.toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`,
      });
    }
  }
  return items.slice(0, 6);
}

export default async function MainLayout({ children }) {
  const data = await getFinanceData();
  const { suggestions } = buildInsights(data);

  return (
    <AppShell
      user={data.user}
      month={data.now.toLocaleString("en-US", { month: "short", year: "numeric" })}
      notifications={buildNotifications(data)}
      insightCount={suggestions.length}
    >
      {children}
    </AppShell>
  );
}

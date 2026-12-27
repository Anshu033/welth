import { getFinanceData } from "@/lib/data";
import { buildInsights, healthScore } from "@/lib/finance";
import { InsightsView } from "@/components/app/insights-view";

export const metadata = { title: "AI Insights" };
// Gemini can take longer than Vercel's default function time limit.
export const maxDuration = 60;

export default async function InsightsPage() {
  const data = await getFinanceData();
  const health = healthScore({
    transactions: data.transactions,
    balance: data.accounts.reduce((s, a) => s + a.balance, 0),
    budget: data.budget,
    budgetSpent: data.budgetSpent,
    now: data.now,
  });

  return (
    <InsightsView
      userKey={data.user.email}
      {...buildInsights(data)}
      health={health}
      overBudget={data.budget > 0 ? Math.max(0, data.budgetSpent - data.budget) : 0}
      count={data.transactions.length}
      accountCount={data.accounts.length}
    />
  );
}

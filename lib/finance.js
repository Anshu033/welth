// Pure financial calculations. Every number shown in the UI comes from here,
// computed from the user's own transactions.

export const monthKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

export const shiftMonth = (date, offset) =>
  new Date(date.getFullYear(), date.getMonth() + offset, 1);

export const sum = (list) => list.reduce((total, t) => total + t.amount, 0);

export function monthTotals(transactions, date) {
  const key = monthKey(date);
  const month = transactions.filter((t) => monthKey(t.date) === key);
  const income = sum(month.filter((t) => t.type === "INCOME"));
  const expense = sum(month.filter((t) => t.type === "EXPENSE"));
  return { income, expense, savings: income - expense, count: month.length };
}

export const percentChange = (current, previous) =>
  previous > 0 ? ((current - previous) / previous) * 100 : null;

export function monthlySeries(transactions, now, months = 6) {
  return Array.from({ length: months }, (_, i) => {
    const date = shiftMonth(now, i - months + 1);
    const { income, expense } = monthTotals(transactions, date);
    return { label: date.toLocaleString("en-US", { month: "short" }), income, expense };
  });
}

export function categorySpend(transactions, date) {
  const key = monthKey(date);
  const totals = {};
  for (const t of transactions) {
    if (t.type !== "EXPENSE" || monthKey(t.date) !== key) continue;
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  }
  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function budgetStatus(spent, cap) {
  const percent = cap > 0 ? (spent / cap) * 100 : 0;
  if (percent > 100) return { percent, key: "over", label: "Over Budget" };
  if (percent >= 80) return { percent, key: "near", label: "Near Limit" };
  return { percent, key: "ok", label: "On Track" };
}

// Average monthly spend per category over the previous months that have data.
export function categoryBaseline(transactions, now, months = 3) {
  const totals = {};
  let activeMonths = 0;
  for (let i = 1; i <= months; i++) {
    const spend = categorySpend(transactions, shiftMonth(now, -i));
    if (spend.length) activeMonths++;
    for (const { category, amount } of spend) {
      totals[category] = (totals[category] || 0) + amount;
    }
  }
  for (const category in totals) totals[category] /= activeMonths || 1;
  return totals;
}

const MONTHLY_FACTOR = { DAILY: 30, WEEKLY: 52 / 12, MONTHLY: 1, YEARLY: 1 / 12 };

export const recurringMonthlyCost = (transactions) =>
  transactions
    .filter((t) => t.isRecurring && t.type === "EXPENSE")
    .reduce((total, t) => total + t.amount * (MONTHLY_FACTOR[t.recurringInterval] || 0), 0);

// Score out of 100. Parts without enough data are left out and the rest rescaled.
export function healthScore({ transactions, balance, budget, budgetSpent, now }) {
  const current = monthTotals(transactions, now);
  const previous = monthTotals(transactions, shiftMonth(now, -1));
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const parts = [];

  if (current.income > 0) {
    parts.push({
      label: "Savings rate (20%+ is full marks)",
      max: 40,
      ratio: clamp(current.savings / current.income / 0.2),
    });
  }
  if (budget > 0) {
    parts.push({
      label: "Staying within your monthly budget",
      max: 30,
      ratio: budgetSpent <= budget ? 1 : clamp(1 - (budgetSpent - budget) / budget),
    });
  }
  if (previous.expense > 0) {
    parts.push({
      label: "Spending compared with last month",
      max: 15,
      ratio: clamp(1 - (current.expense - previous.expense) / previous.expense),
    });
  }
  const monthlyNeed = previous.expense || current.expense;
  if (monthlyNeed > 0) {
    parts.push({
      label: "Cash buffer (3 months of expenses)",
      max: 15,
      ratio: clamp(balance / (monthlyNeed * 3)),
    });
  }

  if (!parts.length) return { score: null, parts: [] };
  const max = parts.reduce((t, p) => t + p.max, 0);
  const got = parts.reduce((t, p) => t + p.max * p.ratio, 0);
  return {
    score: Math.round((got / max) * 100),
    parts: parts.map((p) => ({ label: p.label, max: p.max, points: Math.round(p.max * p.ratio) })),
  };
}

export function buildInsights({ transactions, caps, now }) {
  const spend = categorySpend(transactions, now);
  const baseline = categoryBaseline(transactions, now);
  const current = monthTotals(transactions, now);
  const suggestions = [];

  for (const { category, amount } of spend) {
    const cap = caps.find((c) => c.category === category)?.amount;
    const usual = baseline[category];
    if (cap && amount > cap) {
      suggestions.push({ id: `over-${category}`, kind: "over", category, value: amount - cap, spent: amount, reference: cap });
    } else if (usual && amount > usual * 1.15 && amount - usual >= 10) {
      suggestions.push({ id: `spike-${category}`, kind: "spike", category, value: amount - usual, spent: amount, reference: usual });
    }
  }
  suggestions.sort((a, b) => b.value - a.value);

  const recurring = recurringMonthlyCost(transactions);
  if (recurring > 0) {
    suggestions.push({
      id: "recurring",
      kind: "recurring",
      value: recurring,
      reference: transactions.filter((t) => t.isRecurring && t.type === "EXPENSE").length,
    });
  }

  const patterns = [];
  const expenses = transactions.filter(
    (t) => t.type === "EXPENSE" && monthKey(t.date) === monthKey(now)
  );
  const total = sum(expenses);
  if (total > 0) {
    const weekend = sum(expenses.filter((t) => [0, 5, 6].includes(new Date(t.date).getDay())));
    patterns.push({
      id: "weekend",
      tone: "amber",
      title: "Friday to Sunday spending",
      detail: `${Math.round((weekend / total) * 100)}% of this month's spending happened on a Friday, Saturday or Sunday.`,
    });
    const largest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
    patterns.push({
      id: "largest",
      tone: "negative",
      title: "Largest expense this month",
      detail: `${largest.description || largest.category}: ${largest.amount.toFixed(2)} USD, ${Math.round((largest.amount / total) * 100)}% of the month's spending.`,
    });
  }
  if (current.income > 0) {
    const rate = (current.savings / current.income) * 100;
    patterns.push({
      id: "rate",
      tone: rate >= 0 ? "positive" : "negative",
      title: rate >= 0 ? "Savings rate" : "Spending exceeds income",
      detail:
        rate >= 0
          ? `You have kept ${rate.toFixed(1)}% of this month's income so far.`
          : `Expenses are ${Math.abs(rate).toFixed(1)}% higher than income this month.`,
    });
  }

  const excess = suggestions
    .filter((s) => s.kind !== "recurring")
    .reduce((t, s) => t + s.value, 0);

  return { suggestions, patterns, excess };
}

import Link from "next/link";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, PiggyBank, Plus, Sparkles,
  TrendingDown, TrendingUp, Wallet,
} from "lucide-react";
import { getFinanceData } from "@/lib/data";
import { budgetStatus, buildInsights, categorySpend, monthTotals, monthlySeries, percentChange, shiftMonth } from "@/lib/finance";
import { categoryName, formatMoney, formatSigned } from "@/lib/format";
import { BreakdownDonut, CashflowChart } from "@/components/app/dashboard-charts";
import { AccountFilter } from "@/components/app/account-filter";
import { AccountsSection } from "@/components/app/accounts-section";
import { EmptyState, IconTile, Pill } from "@/components/app/primitives";
import CreateAccountDrawer from "@/components/create-account-drawer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

function Kpi({ label, value, icon, tone, valueClass, note, noteClass, noteIcon: NoteIcon }) {
  return (
    <article className="flex flex-col justify-between gap-4 rounded-md border border-border bg-card p-6">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-label-md text-muted-foreground">{label}</h3>
        <IconTile icon={icon} tone={tone} className="h-8 w-8" />
      </header>
      <div className="flex flex-col gap-1">
        <p className={cn("break-all font-mono text-mono-lg tabular-nums", valueClass)}>{value}</p>
        <p className={cn("flex items-center gap-1 text-body-sm text-muted-foreground", noteClass)}>
          {NoteIcon && <NoteIcon className="h-3.5 w-3.5 shrink-0" />}
          {note}
        </p>
      </div>
    </article>
  );
}

// Green when the change is good news (more income, less spending).
function trend(change, goodWhenUp, label) {
  if (change === null) return { note: "No data for last month yet" };
  const up = change >= 0;
  return {
    note: `${up ? "+" : ""}${change.toFixed(1)}% ${label}`,
    noteClass: up === goodWhenUp ? "text-positive" : "text-negative",
    noteIcon: up ? TrendingUp : TrendingDown,
  };
}

const BAR = { ok: "bg-positive", near: "bg-primary", over: "bg-negative" };
const AMOUNT = { ok: "text-muted-foreground", near: "text-gold", over: "text-negative" };

export default async function DashboardPage({ searchParams }) {
  const data = await getFinanceData();
  const { account: accountParam } = await searchParams;
  const { accounts, now } = data;

  if (!accounts.length) {
    return (
      <div className="panel">
        <EmptyState icon={Wallet} title={`Welcome${data.user.name ? `, ${data.user.name.split(" ")[0]}` : ""}`}>
          <p className="mb-4">Create your first account to start tracking income, expenses and budgets.</p>
          <CreateAccountDrawer>
            <Button type="button"><Plus className="h-4 w-4" />Create account</Button>
          </CreateAccountDrawer>
        </EmptyState>
      </div>
    );
  }

  const selected = accounts.find((a) => a.id === accountParam);
  const transactions = selected ? data.transactions.filter((t) => t.accountId === selected.id) : data.transactions;
  const balance = selected ? selected.balance : accounts.reduce((t, a) => t + a.balance, 0);

  const current = monthTotals(transactions, now);
  const previousDate = shiftMonth(now, -1);
  const previous = monthTotals(transactions, previousDate);
  const previousName = previousDate.toLocaleString("en-US", { month: "short" });
  const monthName = now.toLocaleString("en-US", { month: "long" });
  const series = monthlySeries(transactions, now);
  const breakdown = categorySpend(transactions, now);
  const recent = transactions.slice(0, 4);
  const { suggestions, patterns } = buildInsights({ ...data, transactions });

  // Category caps if set, otherwise the single monthly budget.
  const capSpend = categorySpend(data.budgetTransactions, now);
  const budgetRows = data.caps.length
    ? data.caps.map((c) => ({
        name: categoryName(c.category),
        cap: c.amount,
        spent: capSpend.find((s) => s.category === c.category)?.amount ?? 0,
      }))
    : data.budget
      ? [{ name: `Monthly budget (${data.defaultAccount?.name})`, cap: data.budget, spent: data.budgetSpent }]
      : [];
  budgetRows.sort((a, b) => b.spent / b.cap - a.spent / a.cap);

  const top = suggestions[0];
  const headline = !top
    ? patterns[0]?.detail ?? "Add a few transactions and your spending patterns will show up here."
    : top.kind === "recurring"
      ? `Recurring expenses add up to about ${formatMoney(top.value)} a month.`
      : top.kind === "over"
        ? `${categoryName(top.category)} is ${formatMoney(top.value)} over its cap this month.`
        : `${categoryName(top.category)} spending is ${formatMoney(top.value)} above your recent monthly average.`;

  return (
    <>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-headline-md">Welcome back{data.user.name ? `, ${data.user.name.split(" ")[0]}` : ""}</h2>
          <p className="text-body-md text-muted-foreground">
            {current.count === 0 ? (
              `No transactions recorded in ${monthName} yet.`
            ) : (
              <>
                Your net cashflow in {monthName} is{" "}
                <span className={cn("font-mono", current.savings >= 0 ? "text-positive" : "text-negative")}>{formatSigned(current.savings)}</span>.
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AccountFilter accounts={accounts} value={selected?.id ?? ""} />
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link href="/transaction/create"><Plus className="h-4 w-4" />Add Transaction</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Balance" value={formatMoney(balance)} icon={Wallet}
          note={selected ? selected.name : `Across ${accounts.length} account${accounts.length > 1 ? "s" : ""}`} />
        <Kpi label={`Income in ${monthName}`} value={formatMoney(current.income)} icon={ArrowDownLeft} tone="positive"
          {...trend(percentChange(current.income, previous.income), true, `vs ${previousName}`)} />
        <Kpi label={`Expenses in ${monthName}`} value={formatMoney(current.expense)} icon={ArrowUpRight} tone="negative"
          {...trend(percentChange(current.expense, previous.expense), false, `vs ${previousName}`)} />
        <Kpi label="Monthly Savings" value={formatMoney(current.savings)} icon={PiggyBank}
          valueClass={current.savings >= 0 ? "text-positive" : "text-negative"}
          note={current.income > 0 ? `${((current.savings / current.income) * 100).toFixed(1)}% of monthly income` : "No income recorded yet"} />
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="panel flex min-w-0 flex-col justify-between gap-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-title-lg">Income vs Expense Analytics</h3>
              <p className="text-body-sm text-muted-foreground">6-month cashflow comparison ({series[0].label} – {series.at(-1).label})</p>
            </div>
            <div className="flex gap-4 text-label-md text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-positive" />Income</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-primary" />Expenses</span>
            </div>
          </div>
          <CashflowChart data={series} />
        </div>
        <div className="panel flex min-w-0 flex-col justify-between gap-4 lg:col-span-4">
          <div>
            <h3 className="text-title-lg">Expense Breakdown</h3>
            <p className="text-body-sm text-muted-foreground">{monthName} category distribution</p>
          </div>
          {breakdown.length ? <BreakdownDonut data={breakdown} /> : <EmptyState title="No expenses this month" />}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="panel flex min-w-0 flex-col gap-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-title-lg">Recent Transactions</h3>
            <Link href="/transactions" className="text-label-md text-gold hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? <EmptyState title="No transactions yet" /> : (
            <ul className="divide-y divide-border">
              {recent.map((t) => (
                <li key={t.id}>
                  <Link href={`/transaction/create?edit=${t.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-elevated">
                    <span className="min-w-0">
                      <span className="block truncate text-body-md">{t.description || categoryName(t.category)}</span>
                      <span className="block text-body-sm text-muted-foreground">
                        {categoryName(t.category)} • {new Date(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </span>
                    <span className={cn("font-mono text-mono-md tabular-nums", t.type === "INCOME" && "text-positive")}>
                      {formatSigned(t.type === "INCOME" ? t.amount : -t.amount)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel flex flex-col gap-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-title-lg">Budget Progress</h3>
            <Link href="/budgets" className="text-label-md text-gold hover:underline">Manage</Link>
          </div>
          {budgetRows.length === 0 ? (
            <EmptyState title="No budget set"><Link href="/budgets" className="text-gold hover:underline">Set a monthly budget</Link></EmptyState>
          ) : (
            budgetRows.slice(0, 4).map((row) => {
              const status = budgetStatus(row.spent, row.cap);
              return (
                <div key={row.name} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-body-sm">
                    <span className="truncate text-label-md">{row.name}</span>
                    <span className={cn("whitespace-nowrap font-mono", AMOUNT[status.key])}>{formatMoney(row.spent)} / {formatMoney(row.cap)}</span>
                  </div>
                  <div role="progressbar" aria-label={row.name} aria-valuenow={Math.round(status.percent)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-elevated">
                    <div className={cn("h-full rounded-full", BAR[status.key])} style={{ width: `${Math.min(status.percent, 100)}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="panel flex flex-col justify-between gap-4 lg:col-span-3">
          <div className="flex flex-col gap-3">
            <Pill tone="amber" className="self-start"><Sparkles className="h-3 w-3" />Financial Insights</Pill>
            <h3 className="text-title-lg">Monthly Overview</h3>
            <p className="text-body-md text-muted-foreground">{headline}</p>
          </div>
          <Button asChild variant="outline" className="h-auto justify-between whitespace-normal py-2 text-left text-label-md">
            <Link href="/insights">
              {suggestions.length ? `View ${suggestions.length} recommendation${suggestions.length > 1 ? "s" : ""}` : "Open insights"}
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </Button>
        </div>
      </section>

      <AccountsSection accounts={accounts} />
    </>
  );
}

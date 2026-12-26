"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronUp, Download, Pencil,
  RefreshCw, Search, Trash2, TrendingUp, X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { bulkDeleteTransactions } from "@/actions/accounts";
import { defaultCategories } from "@/data/categories";
import { categoryName, formatMoney, formatSigned } from "@/lib/format";
import { monthKey } from "@/lib/finance";
import { cn } from "@/lib/utils";
import { EmptyState, IconTile, Pill } from "./primitives";
import { Modal } from "./modal";

const PAGE_SIZE = 10;
const fmtDate = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

const periodLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 1).toLocaleString("en-US", { month: "short", year: "numeric" });
};

// Quote every cell, and defuse values a spreadsheet would run as a formula.
const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export function TransactionTable({ transactions, accounts, initial = {}, showSummary = true }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState(initial.category ?? "");
  const [accountId, setAccountId] = useState("");
  const [recurring, setRecurring] = useState("");
  const [period, setPeriod] = useState(initial.period ?? "");
  const [sort, setSort] = useState({ field: "date", dir: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(null);

  const accountName = useMemo(() => Object.fromEntries(accounts.map((a) => [a.id, a.name])), [accounts]);
  const periods = useMemo(() => [...new Set(transactions.map((t) => monthKey(t.date)))], [transactions]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = transactions.filter(
      (t) =>
        (!type || t.type === type) &&
        (!category || t.category === category) &&
        (!accountId || t.accountId === accountId) &&
        (!recurring || String(t.isRecurring) === recurring) &&
        (!period || monthKey(t.date) === period) &&
        (!term ||
          [t.description, categoryName(t.category), accountName[t.accountId], t.amount.toFixed(2)]
            .join(" ")
            .toLowerCase()
            .includes(term))
    );
    const compare = {
      date: (a, b) => new Date(a.date) - new Date(b.date),
      amount: (a, b) => a.amount - b.amount,
      category: (a, b) => categoryName(a.category).localeCompare(categoryName(b.category)),
      description: (a, b) => (a.description || "").localeCompare(b.description || ""),
    }[sort.field];
    return list.sort((a, b) => (sort.dir === "asc" ? compare(a, b) : -compare(a, b)));
  }, [transactions, search, type, category, accountId, recurring, period, sort, accountName]);

  // Any filter change returns to page 1 and drops the selection, so hidden rows are never deleted.
  useEffect(() => {
    setPage(1);
    setSelected([]);
  }, [search, type, category, accountId, recurring, period]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const inflow = rows.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
  const outflow = rows.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
  const filtered = search || type || category || accountId || recurring || period;
  const allChecked = visible.length > 0 && visible.every((t) => selected.includes(t.id));

  const clear = () => {
    setSearch(""); setType(""); setCategory(""); setAccountId(""); setRecurring(""); setPeriod("");
  };

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const remove = () => {
    const ids = confirm;
    startTransition(async () => {
      const result = await bulkDeleteTransactions(ids);
      if (result.success) {
        toast.success(ids.length === 1 ? "Transaction deleted" : `${ids.length} transactions deleted`);
        setSelected([]);
        setConfirm(null);
        router.refresh();
      } else {
        toast.error(result.error || "Couldn't delete");
      }
    });
  };

  const exportCsv = () => {
    const header = ["Date", "Description", "Category", "Account", "Type", "Amount", "Recurring"];
    const lines = rows.map((t) => [
      new Date(t.date).toLocaleDateString("en-CA"),
      t.description,
      categoryName(t.category),
      accountName[t.accountId],
      t.type,
      (t.type === "EXPENSE" ? -t.amount : t.amount).toFixed(2),
      t.isRecurring ? t.recurringInterval : "",
    ]);
    const csv = [header, ...lines].map((l) => l.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "welth-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const SortHeader = ({ field, children, className }) => (
    <th className={cn("px-4 py-2 font-medium", className)} aria-sort={sort.field === field ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        className={cn("inline-flex items-center gap-1 text-label-md hover:text-foreground", sort.field === field && "text-foreground")}
        onClick={() => setSort((s) => ({ field, dir: s.field === field && s.dir === "desc" ? "asc" : "desc" }))}
      >
        {children}
        {sort.field === field && (sort.dir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
      </button>
    </th>
  );

  const select = (label, value, set, options) => (
    <select aria-label={label} className="control !w-auto grow basis-[45%] !text-label-md sm:grow-0 sm:basis-auto" value={value} onChange={(e) => set(e.target.value)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <>
      {showSummary && (
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            ["Total Inflow", formatSigned(inflow), "text-positive", ArrowDownLeft, "positive"],
            ["Total Outflow", formatSigned(-outflow), "", ArrowUpRight, "negative"],
            ["Net Cashflow", formatSigned(inflow - outflow), inflow >= outflow ? "text-gold" : "text-negative", TrendingUp, "amber"],
          ].map(([label, value, color, icon, tone]) => (
            <article key={label} className="flex items-center justify-between gap-2 rounded-md border border-border bg-card p-4">
              <div className="min-w-0">
                <p className="text-label-md text-muted-foreground">{label}</p>
                <p className={cn("break-all font-mono text-headline-md", color)}>{value}</p>
              </div>
              <IconTile icon={icon} tone={tone} />
            </article>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 2xl:flex-row 2xl:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input type="search" aria-label="Search transactions" className="control pl-10" placeholder="Search descriptions, categories, accounts…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {select("Type", type, setType, [["", "All Types"], ["INCOME", "Income"], ["EXPENSE", "Expense"]])}
          {select("Category", category, setCategory, [["", "All Categories"], ...defaultCategories.map((c) => [c.id, c.name])])}
          {accounts.length > 1 && select("Account", accountId, setAccountId, [["", "All Accounts"], ...accounts.map((a) => [a.id, a.name])])}
          {select("Period", period, setPeriod, [["", "All Time"], ...periods.map((p) => [p, periodLabel(p)])])}
          {select("Recurring", recurring, setRecurring, [["", "Any Schedule"], ["true", "Recurring"], ["false", "One-time"]])}
          {filtered && <Button variant="ghost" size="icon" onClick={clear} aria-label="Clear filters"><X className="h-4 w-4" /></Button>}
          {selected.length > 0 && (
            <Button variant="destructive" onClick={() => setConfirm(selected)}>
              <Trash2 className="h-4 w-4" />Delete ({selected.length})
            </Button>
          )}
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}><Download className="h-4 w-4" />Export CSV</Button>
        </div>
      </section>

      <section className={cn("overflow-hidden rounded-lg border border-border bg-card", pending && "opacity-60")} aria-busy={pending}>
        {visible.length === 0 ? (
          <EmptyState icon={Search} title={transactions.length ? "No matching transactions" : "No transactions yet"}>
            {transactions.length ? (
              <button type="button" className="text-gold hover:underline" onClick={clear}>Clear filters</button>
            ) : (
              <Link href="/transaction/create" className="text-gold hover:underline">Add your first transaction</Link>
            )}
          </EmptyState>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="border-b border-border bg-shell text-muted-foreground">
                <tr>
                  <th className="w-10 pl-4">
                    <input type="checkbox" className="h-4 w-4 accent-primary" aria-label="Select all on this page" checked={allChecked} onChange={() => setSelected(allChecked ? [] : visible.map((t) => t.id))} />
                  </th>
                  <SortHeader field="description">Merchant & Description</SortHeader>
                  <SortHeader field="category">Category</SortHeader>
                  <th className="px-4 py-2 text-label-md">Account</th>
                  <SortHeader field="date">Date</SortHeader>
                  <SortHeader field="amount" className="text-right">Amount</SortHeader>
                  <th className="px-4 py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((t) => (
                  <tr key={t.id} className="hover:bg-elevated">
                    <td className="pl-4">
                      <input type="checkbox" className="h-4 w-4 accent-primary" aria-label={`Select ${t.description || categoryName(t.category)}`} checked={selected.includes(t.id)} onChange={() => toggle(t.id)} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <IconTile icon={t.type === "INCOME" ? ArrowDownLeft : ArrowUpRight} tone={t.type === "INCOME" ? "positive" : "neutral"} />
                        <div className="min-w-0 max-w-64">
                          <p className="truncate text-body-md">{t.description || categoryName(t.category)}</p>
                          {t.isRecurring ? (
                            <p className="flex items-center gap-1 text-body-sm text-muted-foreground">
                              <RefreshCw className="h-3 w-3" />
                              {t.recurringInterval?.toLowerCase()}
                              {t.nextRecurringDate && `, next ${fmtDate(t.nextRecurringDate)}`}
                            </p>
                          ) : (
                            <p className="text-body-sm text-muted-foreground">One-time</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4"><Pill tone={t.type === "INCOME" ? "positive" : "amber"}>{categoryName(t.category)}</Pill></td>
                    <td className="px-4 text-body-sm text-muted-foreground">{accountName[t.accountId]}</td>
                    <td className="whitespace-nowrap px-4 font-mono text-mono-sm text-muted-foreground">{fmtDate(t.date)}</td>
                    <td className={cn("whitespace-nowrap px-4 text-right font-mono text-mono-md", t.type === "INCOME" && "text-positive")}>
                      {formatSigned(t.type === "INCOME" ? t.amount : -t.amount)}
                    </td>
                    <td className="pr-2">
                      <div className="flex justify-end">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/transaction/create?edit=${t.id}`} aria-label="Edit transaction"><Pencil className="h-3.5 w-3.5" /></Link>
                        </Button>
                        <Button variant="ghost" size="sm" aria-label="Delete transaction" onClick={() => setConfirm([t.id])}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-shell px-4 py-2">
          <p className="text-body-sm text-muted-foreground">
            Showing {visible.length} of {rows.length} transactions{period && ` in ${periodLabel(period)}`}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-body-sm text-muted-foreground">Page {current} of {pages}</span>
            <Button variant="outline" size="sm" disabled={current === 1} onClick={() => { setPage(current - 1); setSelected([]); }}>Previous</Button>
            <Button variant="outline" size="sm" disabled={current === pages} onClick={() => { setPage(current + 1); setSelected([]); }}>Next</Button>
          </div>
        </div>
      </section>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Delete transactions?">
        <p className="mb-4 text-body-md text-muted-foreground">
          {confirm?.length === 1 ? "This transaction" : `These ${confirm?.length} transactions`} will be removed and account balances adjusted. This can&apos;t be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
          <Button variant="destructive" onClick={remove} disabled={pending}>{pending ? "Deleting…" : "Delete"}</Button>
        </div>
      </Modal>
    </>
  );
}

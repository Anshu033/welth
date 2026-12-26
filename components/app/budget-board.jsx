"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, Car, Film, Gift, GraduationCap, HeartPulse, Home, MoreHorizontal,
  Pencil, Plane, Plus, Receipt, Shield, ShoppingBag, ShoppingCart, Smile,
  UtensilsCrossed, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteCategoryCap, moveBudget, saveCategoryCap, updateBudget } from "@/actions/budget";
import { defaultCategories } from "@/data/categories";
import { budgetStatus } from "@/lib/finance";
import { categoryName, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EmptyState, Field, IconTile, Pill } from "./primitives";
import { Modal } from "./modal";

const ICONS = {
  housing: Home, transportation: Car, groceries: ShoppingCart, utilities: Zap,
  entertainment: Film, food: UtensilsCrossed, shopping: ShoppingBag, healthcare: HeartPulse,
  education: GraduationCap, personal: Smile, travel: Plane, insurance: Shield,
  gifts: Gift, bills: Receipt,
};
const TONE = { ok: "positive", near: "amber", over: "negative" };
const BAR = { ok: "bg-positive", near: "bg-primary", over: "bg-negative" };

export function BudgetBoard({ budget, spent, caps, spend, capsReady, accountName, daysLeft, monthName, preset }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // null | { kind: "total" } | { kind: "cap", category, amount, isNew } | { kind: "move", to }
  const [modal, setModal] = useState(
    preset && capsReady ? { kind: "cap", ...preset, isNew: !caps.some((c) => c.category === preset.category) } : null
  );
  const [value, setValue] = useState(preset?.amount ?? "");
  const [category, setCategory] = useState(preset?.category ?? "");

  const rows = caps
    .map((c) => {
      const used = spend[c.category] ?? 0;
      return { ...c, spent: used, ...budgetStatus(used, c.amount) };
    })
    .sort((a, b) => b.percent - a.percent);
  const capTotal = caps.reduce((s, c) => s + c.amount, 0);
  const capSpent = rows.reduce((s, r) => s + r.spent, 0);

  // Headline figures follow the overall budget when set, otherwise the category caps.
  const total = budget ?? (caps.length ? capTotal : null);
  const used = budget != null ? spent : capSpent;
  const remaining = total == null ? null : total - used;
  const over = rows.find((r) => r.key === "over");
  const donor = over && rows.filter((r) => r.amount - r.spent > 0).sort((a, b) => b.amount - b.spent - (a.amount - a.spent))[0];
  const unused = defaultCategories.filter((c) => c.type === "EXPENSE" && !caps.some((x) => x.category === c.id));

  const open = (next, amount = "") => {
    setValue(amount === "" ? "" : String(Number(amount.toFixed?.(2) ?? amount)));
    setCategory(next.category ?? unused[0]?.id ?? "");
    setModal(next);
  };

  const run = (action, message) => {
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        toast.success(message);
        setModal(null);
        if (preset) router.replace("/budgets");
        router.refresh();
      } else {
        toast.error(result.error || "Something went wrong");
      }
    });
  };

  const submit = (e) => {
    e.preventDefault();
    if (modal.kind === "total") run(() => updateBudget(Number(value)), "Monthly budget saved");
    else if (modal.kind === "cap") run(() => saveCategoryCap(category, value), "Category cap saved");
    else run(() => moveBudget(category, modal.to, value), "Budget rebalanced");
  };

  return (
    <>
      <section className="panel flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-headline-md">Monthly Budget Overview</h2>
          <p className="max-w-md text-body-md text-muted-foreground">
            {total == null
              ? `Set a monthly budget for ${accountName ?? "your default account"} to start tracking.`
              : <>
                  You have <span className={cn("font-mono", remaining >= 0 ? "text-positive" : "text-negative")}>{formatMoney(remaining)}</span> remaining with {daysLeft} day{daysLeft === 1 ? "" : "s"} left in {monthName}.
                </>}
          </p>
          <p className="mt-1 text-body-sm text-muted-foreground">Tracks expenses on {accountName ?? "your default account"}.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => open({ kind: "total" }, budget ?? "")} disabled={!accountName}>
            <Pencil className="h-3.5 w-3.5" />{budget == null ? "Set monthly budget" : "Edit monthly budget"}
          </Button>
        </div>
        <dl className="grid gap-4 sm:grid-cols-3">
          {[
            ["Total Budgeted", total == null ? "—" : formatMoney(total), ""],
            ["Spent to Date", formatMoney(used), "text-gold"],
            ["Remaining", remaining == null ? "—" : formatMoney(remaining), remaining < 0 ? "text-negative" : "text-positive"],
          ].map(([label, text, color]) => (
            <div key={label} className="min-w-40 rounded border border-border bg-shell p-4">
              <dt className="text-label-md text-muted-foreground">{label}</dt>
              <dd className={cn("font-mono text-title-lg", color)}>{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {budget != null && total > 0 && (
        <div role="progressbar" aria-label="Monthly budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((used / total) * 100)} className="h-2 overflow-hidden rounded-full bg-elevated">
          <div className={cn("h-full", BAR[budgetStatus(used, total).key])} style={{ width: `${Math.min((used / total) * 100, 100)}%` }} />
        </div>
      )}

      {over && (
        <section role="alert" className="flex flex-col justify-between gap-4 rounded-md border border-negative/50 bg-negative-soft/60 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <IconTile icon={AlertTriangle} tone="negative" />
            <div>
              <p className="text-title-md">{categoryName(over.category)} exceeded its cap by {formatMoney(over.spent - over.amount)}</p>
              <p className="text-body-sm text-muted-foreground">
                {Math.round(over.percent)}% of {formatMoney(over.amount)} used.{donor && ` ${categoryName(donor.category)} still has ${formatMoney(donor.amount - donor.spent)} of room.`}
              </p>
            </div>
          </div>
          {donor && (
            <Button variant="outline" size="sm" onClick={() => {
              open({ kind: "move", to: over.category }, Math.min(over.spent - over.amount, donor.amount - donor.spent));
              setCategory(donor.category);
            }}>
              Rebalance Budget
            </Button>
          )}
        </section>
      )}

      {!capsReady && (
        <section className="panel text-body-md text-muted-foreground">
          Category caps need one new database table. Run <code className="font-mono text-gold">npx prisma migrate deploy</code> once, then reload. Your monthly budget works without it.
        </section>
      )}

      {capsReady && (
        <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <article key={row.category} className={cn("panel flex flex-col gap-4 !rounded-md", row.key === "over" && "!border-negative/60")}>
              <header className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <IconTile icon={ICONS[row.category] ?? MoreHorizontal} tone={TONE[row.key]} />
                  <div className="min-w-0">
                    <h3 className="truncate text-title-md">{categoryName(row.category)}</h3>
                    <p className="text-body-sm text-muted-foreground">Cap {formatMoney(row.amount)}</p>
                  </div>
                </div>
                <Pill tone={TONE[row.key]}>{row.label}</Pill>
              </header>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <p className={cn("font-mono text-headline-md", row.key === "over" && "text-negative")}>{formatMoney(row.spent)}</p>
                <p className={cn("font-mono text-mono-sm", row.key === "over" ? "text-negative" : row.key === "near" ? "text-gold" : "text-positive")}>
                  {row.key === "over" ? `${formatMoney(row.spent - row.amount)} over` : `${formatMoney(row.amount - row.spent)} left`}
                </p>
              </div>
              <div role="progressbar" aria-label={categoryName(row.category)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(row.percent)} className="h-2.5 overflow-hidden rounded-full bg-elevated">
                <div className={cn("h-full rounded-full", BAR[row.key])} style={{ width: `${Math.min(row.percent, 100)}%` }} />
              </div>
              <footer className="flex items-center justify-between gap-2 border-t border-border pt-2 text-body-sm text-muted-foreground">
                <span>{Math.round(row.percent)}% used</span>
                <span className="flex gap-3">
                  <Link href={`/transactions?category=${row.category}`} className="hover:text-foreground">View details</Link>
                  <button type="button" className="text-label-md text-gold hover:underline" onClick={() => open({ kind: "cap", category: row.category }, row.amount)}>Adjust Cap</button>
                </span>
              </footer>
            </article>
          ))}
          {unused.length > 0 && (
            <button type="button" onClick={() => open({ kind: "cap", isNew: true })} className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border text-label-lg text-muted-foreground hover:border-primary hover:text-gold">
              <Plus className="h-6 w-6" />Add category cap
            </button>
          )}
        </section>
      )}

      {capsReady && !rows.length && (
        <EmptyState title="No category caps yet">Add a cap to see per-category pacing and alerts.</EmptyState>
      )}

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.kind === "total" ? "Monthly budget" : modal?.kind === "move" ? `Move budget to ${categoryName(modal.to)}` : modal?.isNew ? "Add category cap" : "Adjust cap"}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          {modal?.kind === "cap" && (
            <Field label="Category">
              <select className="control" value={category} onChange={(e) => setCategory(e.target.value)} disabled={!modal.isNew}>
                {(modal.isNew ? unused : defaultCategories.filter((c) => c.id === category)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          )}
          {modal?.kind === "move" && (
            <Field label="Take from">
              <select className="control" value={category} onChange={(e) => setCategory(e.target.value)}>
                {rows.filter((r) => r.category !== modal.to && r.amount > r.spent).map((r) => (
                  <option key={r.category} value={r.category}>{categoryName(r.category)} ({formatMoney(r.amount - r.spent)} free)</option>
                ))}
              </select>
            </Field>
          )}
          <Field label={modal?.kind === "move" ? "Amount to move" : "Monthly limit"}>
            <input className="control font-mono" type="number" min="0.01" step="0.01" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            {modal?.kind === "cap" && !modal.isNew && (
              <Button type="button" variant="destructive" className="mr-auto" disabled={pending} onClick={() => run(() => deleteCategoryCap(category), "Cap removed")}>Remove</Button>
            )}
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

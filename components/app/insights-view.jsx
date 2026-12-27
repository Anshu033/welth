"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Activity, Gauge, Loader2, RefreshCw, Repeat, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateAiInsights } from "@/actions/insights";
import { categoryName, formatMoney } from "@/lib/format";
import { EmptyState, IconTile, Pill } from "./primitives";

function describe(s) {
  if (s.kind === "over") {
    return {
      icon: Gauge, value: `${formatMoney(s.value)} over`,
      title: `Bring ${categoryName(s.category)} back under its cap`,
      sub: `${formatMoney(s.spent)} spent against a ${formatMoney(s.reference)} cap`,
      body: "Hold further spending in this category until next month, or rebalance from a category with room left.",
      action: "Review budget", href: "/budgets",
    };
  }
  if (s.kind === "spike") {
    return {
      icon: TrendingUp, value: `+${formatMoney(s.value)}`,
      title: `${categoryName(s.category)} is running above your usual level`,
      sub: `${formatMoney(s.spent)} this month vs ${formatMoney(s.reference)} recent monthly average`,
      body: "Setting a cap near your average gives you an early warning before this becomes the new normal.",
      action: "Set a cap", href: `/budgets?cap=${s.category}&amount=${Math.round(s.reference)}`,
    };
  }
  return {
    icon: Repeat, value: `${formatMoney(s.value)}/mo`,
    title: "Review your recurring expenses",
    sub: `${s.reference} recurring entr${s.reference === 1 ? "y" : "ies"}`,
    body: "Cancel anything you no longer use. Even small repeating charges add up over a year.",
    action: "View transactions", href: "/transactions",
  };
}

const ago = (iso) => {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} d ago`;
};

export function InsightsView({ userKey, suggestions, patterns, excess, health, overBudget, count, accountCount }) {
  const [pending, startTransition] = useTransition();
  const [ai, setAi] = useState(null);
  const [dismissed, setDismissed] = useState([]);
  const [showScore, setShowScore] = useState(false);
  const month = new Date().toISOString().slice(0, 7);
  const aiKey = `welth:ai:${userKey}`;
  const dismissKey = `welth:dismissed:${userKey}:${month}`;

  useEffect(() => {
    try {
      setAi(JSON.parse(localStorage.getItem(aiKey)));
      setDismissed(JSON.parse(localStorage.getItem(dismissKey)) ?? []);
    } catch {}
  }, [aiKey, dismissKey]);

  const store = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };

  const dismiss = (id) => {
    const next = [...dismissed, id];
    setDismissed(next);
    store(dismissKey, next);
  };

  const refresh = () => {
    startTransition(async () => {
      try {
        const result = await generateAiInsights();
        if (result.error) return toast.error(result.error);
        setAi(result);
        store(aiKey, result);
        toast.success("Analysis updated");
      } catch {
        toast.error("Couldn't run the analysis. Please try again.");
      }
    });
  };

  const visible = suggestions.filter((s) => !dismissed.includes(s.id));

  return (
    <>
      <section className="panel flex flex-col justify-between gap-6 !p-8 lg:flex-row lg:items-center">
        <div className="flex max-w-2xl flex-col gap-2">
          <Pill tone="amber" className="self-start">
            <Sparkles className="h-3 w-3" />
            {ai ? `AI analysis • Updated ${ago(ai.generatedAt)}` : "Spending analysis"}
          </Pill>
          <h2 className="text-headline-lg">
            {overBudget > 0 ? (
              <>You&apos;re <span className="font-mono text-gold">{formatMoney(overBudget)}</span> over your monthly budget</>
            ) : excess > 0 ? (
              <><span className="font-mono text-gold">{formatMoney(excess)}</span> of this month&apos;s spending is above your caps or usual levels</>
            ) : count ? (
              "Your spending is within your caps and usual levels"
            ) : (
              "Add transactions to unlock your insights"
            )}
          </h2>
          <p className="text-body-lg text-muted-foreground">
            Welth analysed {count} transaction{count === 1 ? "" : "s"} across {accountCount} account{accountCount === 1 ? "" : "s"}.
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-2 lg:items-center">
          <button type="button" onClick={() => setShowScore(!showScore)} aria-expanded={showScore} className="rounded-md border border-border bg-shell px-4 py-3 text-center hover:border-primary">
            <span className="block text-label-md text-muted-foreground">Financial Health Score</span>
            <span className="font-mono text-display-sm text-gold">{health.score ?? "—"}</span>
            {health.score != null && <span className="font-mono text-title-md text-muted-foreground">/100</span>}
            <span className="block text-body-sm text-muted-foreground">How is this calculated?</span>
          </button>
          <Button onClick={refresh} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {pending ? "Analysing…" : ai ? "Refresh Analysis" : "Run AI Analysis"}
          </Button>
        </div>
      </section>

      {showScore && (
        <section className="panel">
          <h3 className="mb-2 text-title-md">Score breakdown</h3>
          {health.parts.length === 0 ? <p className="text-body-md text-muted-foreground">Not enough data yet.</p> : (
            <ul className="divide-y divide-border">
              {health.parts.map((p) => (
                <li key={p.label} className="flex justify-between gap-4 py-2 text-body-md">
                  <span className="text-muted-foreground">{p.label}</span>
                  <span className="font-mono">{p.points}/{p.max}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-body-sm text-muted-foreground">A simple rule-based score. Parts without data are left out and the rest scaled to 100.</p>
        </section>
      )}

      {ai?.items?.length > 0 && (
        <section className="flex flex-col gap-4">
          <h3 className="text-title-lg">AI Recommendations</h3>
          <div className="grid gap-4 md:grid-cols-3">
            {ai.items.map((item) => (
              <article key={item.title} className="panel !rounded-md">
                <IconTile icon={Sparkles} />
                <h4 className="mt-3 text-title-md">{item.title}</h4>
                <p className="mt-1 text-body-md text-muted-foreground">{item.detail}</p>
              </article>
            ))}
          </div>
          <p className="text-body-sm text-muted-foreground">Written by Gemini from your monthly totals. Check figures before acting; this isn&apos;t financial advice.</p>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="flex flex-col gap-4 lg:col-span-3">
          <h3 className="text-title-lg">Personalized Saving Suggestions</h3>
          {visible.length === 0 && <div className="panel"><EmptyState title="No open suggestions">New ones appear when spending changes.</EmptyState></div>}
          {visible.map((s) => {
            const d = describe(s);
            return (
              <article key={s.id} className="panel flex flex-col gap-2 !rounded-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <IconTile icon={d.icon} />
                    <div>
                      <h4 className="text-title-md">{d.title}</h4>
                      <p className="text-body-sm text-muted-foreground">{d.sub}</p>
                    </div>
                  </div>
                  <span className="whitespace-nowrap font-mono text-mono-md text-gold">{d.value}</span>
                </div>
                <p className="text-body-md text-muted-foreground">{d.body}</p>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => dismiss(s.id)}>Dismiss</Button>
                  <Button asChild variant="secondary" size="sm"><Link href={d.href}>{d.action}</Link></Button>
                </div>
              </article>
            );
          })}
          {dismissed.length > 0 && (
            <button type="button" className="self-start text-label-md text-muted-foreground hover:text-foreground" onClick={() => { setDismissed([]); store(dismissKey, []); }}>
              Restore dismissed suggestions
            </button>
          )}
        </section>

        <section className="flex flex-col gap-4 lg:col-span-2">
          <h3 className="text-title-lg">Spending Pattern Detection</h3>
          <div className="panel flex-1">
            {patterns.length === 0 ? <EmptyState icon={Activity} title="No patterns yet">Patterns appear once you have transactions this month.</EmptyState> : (
              <ul className="divide-y divide-border">
                {patterns.map((p) => (
                  <li key={p.id} className="flex gap-2 py-4 first:pt-0 last:pb-0">
                    <IconTile icon={p.tone === "positive" ? TrendingUp : Activity} tone={p.tone} />
                    <div>
                      <p className="text-title-md">{p.title}</p>
                      <p className="text-body-sm text-muted-foreground">{p.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { ArrowLeftRight, ArrowRight, PieChart, ScanLine, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconTile, Logo, Pill } from "@/components/app/primitives";

const NAV = [["#features", "Features"], ["#how-it-works", "How It Works"], ["#use-cases", "Use Cases"]];

const STEPS = [
  ["Add or upload", "Create your accounts, enter transactions, or drop a receipt into the AI scanner."],
  ["Categorize & track", "Receipts get a suggested category, and everything counts against your monthly budget."],
  ["Act on insights", "See what's above your usual level, plus monthly email reports and budget alerts."],
];

const USE_CASES = [
  ["Students", "Keep a monthly allowance on track and see where food and travel money goes."],
  ["Freelancers", "Record irregular income next to expenses and watch net cashflow month by month."],
  ["Households", "Set caps for groceries, utilities and rent, and schedule the bills that repeat."],
];

const PrimaryCta = ({ size }) => (
  <Button asChild size={size}>
    <Link href="/dashboard">
      <SignedIn>Open Dashboard</SignedIn>
      <SignedOut>Get Started</SignedOut>
      {size === "lg" && <ArrowRight className="h-4 w-4" />}
    </Link>
  </Button>
);

const Heading = ({ title, children }) => (
  <div className="mb-8 max-w-2xl">
    <h2 className="mb-2 text-headline-lg">{title}</h2>
    <p className="text-body-lg text-muted-foreground">{children}</p>
  </div>
);

function Feature({ icon, title, text, aside, children }) {
  return (
    <article className="flex flex-1 flex-col items-start justify-between gap-6 rounded-lg border border-border bg-card p-8 transition-colors hover:bg-elevated sm:flex-row">
      <div className="flex h-full w-full flex-1 flex-col justify-between gap-4">
        <div className="flex flex-col gap-4">
          <IconTile icon={icon} className="h-10 w-10" />
          <h3 className="text-title-lg">{title}</h3>
          <p className="text-body-md text-muted-foreground">{text}</p>
        </div>
        {children}
      </div>
      {aside}
    </article>
  );
}

// Illustrative numbers, labelled as sample data in the frame.
function Preview() {
  return (
    <div className="rounded-lg border border-border bg-shell p-4 shadow-xl">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-negative" />
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
          <span className="h-2.5 w-2.5 rounded-full bg-positive" />
          <span className="ml-2 font-mono text-mono-sm text-muted-foreground">welth / dashboard</span>
        </div>
        <Pill tone="amber">Sample data</Pill>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-4">
        {[["Total Balance", "$48,294.18", "Across 3 accounts"], ["Monthly Savings", "$5,607.65", "49.0% savings rate"]].map(([l, v, n]) => (
          <div key={l} className="rounded-md border border-border bg-card p-4">
            <p className="mb-1 text-label-md text-muted-foreground">{l}</p>
            <p className="font-mono text-title-lg sm:text-headline-md">{v}</p>
            <p className="mt-1 text-body-sm text-positive">{n}</p>
          </div>
        ))}
      </div>
      <div className="mb-4 rounded-md border border-border bg-card p-4">
        <div className="mb-2 flex justify-between">
          <span className="text-label-md">Cashflow Trajectory</span>
          <span className="font-mono text-mono-sm text-positive">+$5,607 net</span>
        </div>
        <svg viewBox="0 0 420 110" className="h-24 w-full overflow-visible" aria-hidden="true">
          {[25, 60, 95].map((y) => <line key={y} x1="0" y1={y} x2="420" y2={y} stroke="#37332D" strokeDasharray="3 3" />)}
          <path d="M0,85 C70,78 120,52 180,58 C240,64 300,28 360,22 L420,14" fill="none" stroke="#E9AD57" strokeWidth="2.5" />
          <path d="M0,92 C70,88 120,76 180,80 C240,84 300,68 360,64 L420,56" fill="none" stroke="#F5C982" strokeWidth="2" strokeDasharray="4 4" />
          <circle cx="360" cy="22" r="4" fill="#E9AD57" />
          <circle cx="420" cy="14" r="4" fill="#E9AD57" />
        </svg>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <IconTile icon={Sparkles} />
          <div>
            <p className="text-label-md">Dining above usual level</p>
            <p className="text-body-sm text-muted-foreground">Set a cap to get an early warning</p>
          </div>
        </div>
        <span className="font-mono text-mono-sm text-gold">+$92</span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav aria-label="Page sections" className="hidden gap-8 md:flex">
            {NAV.map(([href, label]) => <a key={href} href={href} className="text-label-lg text-muted-foreground hover:text-foreground">{label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <SignedOut>
              <Button asChild variant="ghost"><Link href="/sign-in">Sign In</Link></Button>
            </SignedOut>
            <PrimaryCta />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border py-12">
          <div className="pointer-events-none absolute -top-32 right-0 h-[520px] w-[520px] rounded-full bg-primary/5 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-6">
              <span className="inline-flex items-center gap-1 self-start rounded-full border border-border bg-card px-2 py-1 text-label-md text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" />AI-Powered Personal Finance
              </span>
              <h1 className="text-balance text-display-sm md:text-display">Take Control of Your Money. Build Your Financial Future.</h1>
              <p className="max-w-prose text-body-lg text-muted-foreground">
                Welth brings your accounts together, tracks expenses, reads receipts with AI and turns your spending into clear insights, so every dollar works toward your goals.
              </p>
              <div className="flex flex-wrap gap-4">
                <PrimaryCta size="lg" />
                <Button asChild variant="outline" size="lg"><a href="#features">Explore Features</a></Button>
              </div>
              <dl className="grid grid-cols-3 gap-4 border-t border-border pt-4">
                {[["Gemini", "AI receipt scanning", "text-foreground"], ["4", "Recurring schedules", "text-gold"], ["CSV", "Export your data", "text-primary"]].map(([v, l, c]) => (
                  <div key={l}>
                    <dt className={`font-mono text-title-lg ${c}`}>{v}</dt>
                    <dd className="text-body-sm text-muted-foreground">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0"><Preview /></div>
          </div>
        </section>

        <section id="features" className="scroll-mt-16 border-b border-border py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Heading title="Everything you need to master your cashflow">Four core workflows built for clarity, speed and automated financial insight.</Heading>
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-7">
                <Feature icon={ArrowLeftRight} title="Expense Tracking" text="Categorized transactions across every account, with instant search, filters, sorting and CSV export."
                  aside={
                    <div className="flex w-full shrink-0 flex-col gap-2 rounded-md border border-border bg-shell p-4 text-body-sm sm:w-56">
                      <p className="flex justify-between">Groceries<span className="font-mono">-$84.62</span></p>
                      <p className="flex justify-between">Salary<span className="font-mono text-positive">+$5,725</span></p>
                    </div>
                  } />
                <Feature icon={ScanLine} title="Receipt Scanning" text="Drop a photo or PDF of a receipt and get the merchant, date, total and category filled in for you."
                  aside={
                    <div className="flex w-full shrink-0 items-center justify-between rounded-md border border-border bg-shell p-4 sm:w-56">
                      <span className="text-label-md text-muted-foreground">You review</span>
                      <span className="font-mono text-mono-sm text-gold">before saving</span>
                    </div>
                  } />
              </div>
              <div className="flex flex-col gap-6 lg:col-span-5">
                <Feature icon={PieChart} title="Smart Budgeting" text="A monthly budget and category caps, with alerts before you overshoot.">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-shell"><div className="h-full w-[78%] rounded-full bg-primary" /></div>
                </Feature>
                <Feature icon={Sparkles} title="AI Insights" text="Spending pattern detection, a financial health score and AI-written suggestions from your own totals.">
                  <Pill tone="amber" className="self-start">Powered by Gemini</Pill>
                </Feature>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-16 border-b border-border bg-shell py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Heading title="From raw receipts to financial clarity in minutes">A simple pipeline that keeps your data structured and actionable.</Heading>
            <ol className="grid gap-6 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex flex-col gap-2 rounded-md border border-border bg-card p-6">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-amber-soft font-mono text-mono-sm text-gold">{i + 1}</span>
                    <h3 className="text-title-md">{title}</h3>
                  </div>
                  <p className="text-body-md text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="use-cases" className="scroll-mt-16 border-b border-border py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Heading title="Made for students, freelancers and households">Replace messy spreadsheets with one place for your money.</Heading>
            <div className="grid gap-6 md:grid-cols-3">
              {USE_CASES.map(([who, text]) => (
                <article key={who} className="flex flex-col justify-between gap-4 rounded-md border border-border bg-card p-6">
                  <p className="text-body-md">{text}</p>
                  <p className="border-t border-border pt-2 text-title-md">{who}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-shell py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="text-body-sm text-muted-foreground">© {new Date().getFullYear()} Welth • Built by AnshuRaj</span>
          </div>
          <div className="flex gap-6 text-body-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how-it-works" className="hover:text-foreground">How It Works</a>
            <Link href="/dashboard" className="text-gold hover:underline">Open App</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

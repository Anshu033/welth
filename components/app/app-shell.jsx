"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  ArrowLeftRight, Bell, Calendar, LayoutDashboard, Menu, PanelLeftClose,
  PanelLeftOpen, PieChart, ScanLine, Settings, Sparkles, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./primitives";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/budgets", label: "Budgets", icon: PieChart },
  { href: "/insights", label: "AI Insights", icon: Sparkles },
  { href: "/scanner", label: "Receipt Scanner", icon: ScanLine },
  { href: "/settings", label: "Settings", icon: Settings },
];

const titleFor = (path) => {
  if (path.startsWith("/account/")) return "Account";
  if (path.startsWith("/transaction/")) return "Transaction";
  if (path.startsWith("/insights")) return "AI Financial Insights";
  return NAV.find((n) => path.startsWith(n.href))?.label ?? "Welth";
};

function Sidebar({ collapsed, onToggle, onClose, path, user, insightCount }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className={cn("flex flex-col gap-8 p-6", collapsed && "px-4")}>
        <div className={cn("flex items-center justify-between gap-2", collapsed && "flex-col")}>
          <Logo compact={collapsed} href="/dashboard" />
          {onToggle && (
            <button type="button" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="inline-flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:bg-card hover:text-foreground">
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Close menu" className="rounded p-2 text-muted-foreground hover:bg-card">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded px-4 py-2 text-label-lg transition-colors",
                  collapsed && "justify-center px-0",
                  active ? "bg-elevated text-primary" : "text-muted-foreground hover:bg-card hover:text-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", href === "/insights" && "text-gold")} />
                {!collapsed && <span className="flex-1">{label}</span>}
                {!collapsed && href === "/insights" && insightCount > 0 && (
                  <span className="rounded-full bg-amber-soft px-1.5 font-mono text-mono-sm text-gold">{insightCount}</span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border p-4">
        <div className={cn("flex items-center gap-2 rounded bg-card p-2", collapsed && "justify-center")}>
          <UserButton />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-label-md">{user.name || "Your account"}</p>
              <p className="truncate text-body-sm text-muted-foreground">{user.email}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppShell({ user, month, notifications, insightCount, children }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [bell, setBell] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("welth:sidebar") === "collapsed");
    } catch {}
  }, []);

  useEffect(() => {
    setDrawer(false);
    setBell(false);
  }, [path]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setDrawer(false);
      setBell(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    setCollapsed((value) => {
      try {
        localStorage.setItem("welth:sidebar", value ? "open" : "collapsed");
      } catch {}
      return !value;
    });
  };

  const sidebarProps = { path, user, insightCount };

  return (
    <div className="flex min-h-screen">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 overflow-y-auto border-r border-border bg-shell lg:block", collapsed ? "w-20" : "w-64")}>
        <Sidebar {...sidebarProps} collapsed={collapsed} onToggle={toggle} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDrawer(false)} />
          <aside className="relative h-full w-64 overflow-y-auto border-r border-border bg-shell">
            <Sidebar {...sidebarProps} onClose={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-shell/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border bg-card text-muted-foreground lg:hidden">
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-title-lg">{titleFor(path)}</h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1 rounded border border-border bg-card px-2 py-1 font-mono text-mono-sm text-muted-foreground sm:inline-flex">
              <Calendar className="h-3.5 w-3.5" />
              {month}
            </span>
            <div className="relative">
              <Button variant="outline" size="icon" aria-label={`Notifications (${notifications.length})`} aria-expanded={bell} onClick={() => setBell(!bell)} className="relative text-muted-foreground">
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />}
              </Button>
              {bell && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setBell(false)} />
                  <div className="fixed inset-x-4 top-16 z-20 rounded-md border border-border bg-elevated p-2 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
                    {notifications.length === 0 && <p className="p-3 text-body-md text-muted-foreground">You&apos;re all caught up.</p>}
                    {notifications.map((n) => (
                      <Link key={n.id} href={n.href} className="block rounded p-3 hover:bg-card">
                        <p className="text-label-lg">{n.title}</p>
                        <p className="text-body-sm text-muted-foreground">{n.detail}</p>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
            <Button asChild>
              <Link href="/scanner" aria-label="Scan receipt">
                <ScanLine className="h-4 w-4" />
                <span className="hidden sm:inline">Scan Receipt</span>
              </Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

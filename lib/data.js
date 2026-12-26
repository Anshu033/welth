import { cache } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/user";
import { monthKey, sum } from "@/lib/finance";

const plain = (t) => ({
  id: t.id,
  type: t.type,
  amount: t.amount.toNumber(),
  description: t.description,
  date: t.date,
  category: t.category,
  accountId: t.accountId,
  isRecurring: t.isRecurring,
  recurringInterval: t.recurringInterval,
  nextRecurringDate: t.nextRecurringDate,
});

// Category caps live in a new table. Until the migration is applied, the rest
// of the app keeps working and the budgets page explains what is missing.
async function getCaps(owner) {
  try {
    const caps = await db.categoryBudget.findMany({ where: owner });
    return { caps: caps.map((c) => ({ category: c.category, amount: c.amount.toNumber() })), capsReady: true };
  } catch (error) {
    if (error.code === "P2021") return { caps: [], capsReady: false };
    throw error;
  }
}

// One load per request, shared by the app shell and the page.
export const getFinanceData = cache(async () => {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  // Filter by the Clerk id so these queries don't have to wait for the user row.
  // Each wait is a round trip to the database.
  const owner = { user: { clerkUserId: userId } };
  const [user, accounts, transactions, budget, capData] = await Promise.all([
    getOrCreateUser(userId),
    db.account.findMany({
      where: owner,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { transactions: true } } },
    }),
    db.transaction.findMany({ where: owner, orderBy: { date: "desc" } }),
    db.budget.findFirst({ where: owner }),
    getCaps(owner),
  ]);

  const list = transactions.map(plain);
  const defaultAccount = accounts.find((a) => a.isDefault) ?? null;
  const now = new Date();
  // The monthly budget and category caps apply to the default account.
  const budgetTransactions = list.filter((t) => t.accountId === defaultAccount?.id);
  const budgetSpent = sum(
    budgetTransactions.filter((t) => t.type === "EXPENSE" && monthKey(t.date) === monthKey(now))
  );

  return {
    user: { name: user.name, email: user.email },
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: a.balance.toNumber(),
      isDefault: a.isDefault,
      transactionCount: a._count.transactions,
    })),
    transactions: list,
    budgetTransactions,
    budget: budget ? budget.amount.toNumber() : null,
    budgetSpent,
    defaultAccount: defaultAccount && { id: defaultAccount.id, name: defaultAccount.name },
    ...capData,
    now,
  };
});

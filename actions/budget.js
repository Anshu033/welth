"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { defaultCategories } from "@/data/categories";

export async function getCurrentBudget(accountId) {
  try {
    const { userId } = await auth();

    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const budget = await db.budget.findFirst({
      where: {
        userId: user.id,
      },
    });

    const currentDate = new Date();

    const startOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );

    const endOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    );

    const expenses = await db.transaction.aggregate({
      where: {
        userId: user.id,
        type: "EXPENSE",
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
        accountId,
      },
      _sum: {
        amount: true,
      },
    });

    return {
      budget: budget
        ? {
            ...budget,
            amount: budget.amount.toNumber(),
          }
        : null,

      currentExpenses: expenses._sum.amount
        ? expenses._sum.amount.toNumber()
        : 0,
    };
  } catch (error) {
    console.error("Error fetching budget:", error);
    throw error;
  }
}

export async function updateBudget(amount) {
  try {
    const { userId } = await auth();

    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    amount = Number(amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount above 0");

    const budget = await db.budget.upsert({
      where: {
        userId: user.id,
      },
      update: {
        amount,
      },
      create: {
        userId: user.id,
        amount,
      },
    });

    revalidatePath("/", "layout");

    return {
      success: true,
      data: {
        ...budget,
        amount: budget.amount.toNumber(),
      },
    };
  } catch (error) {
    console.error("Error updating budget:", error);

    return {
      success: false,
      error: error.message,
    };
  }
}

// ---- Category caps ----

async function requireUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const user = await db.user.findUnique({ where: { clerkUserId: userId } });
  if (!user) throw new Error("User not found");
  return user;
}

const isExpenseCategory = (id) =>
  defaultCategories.some((c) => c.id === id && c.type === "EXPENSE");

const capError = (error) => ({
  success: false,
  error:
    error.code === "P2021"
      ? "Category caps need the database migration first."
      : error.message,
});

export async function saveCategoryCap(category, amount) {
  try {
    const user = await requireUser();
    amount = Number(amount);
    if (!isExpenseCategory(category)) throw new Error("Choose a category");
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount above 0");

    await db.categoryBudget.upsert({
      where: { userId_category: { userId: user.id, category } },
      update: { amount },
      create: { userId: user.id, category, amount },
    });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    return capError(error);
  }
}

export async function deleteCategoryCap(category) {
  try {
    const user = await requireUser();
    await db.categoryBudget.deleteMany({ where: { userId: user.id, category } });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    return capError(error);
  }
}

// Move part of one category's cap to another; the total budgeted stays the same.
export async function moveBudget(from, to, amount) {
  try {
    const user = await requireUser();
    amount = Number(amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount above 0");
    if (from === to) throw new Error("Choose two different categories");

    await db.$transaction(async (tx) => {
      const key = (category) => ({ userId_category: { userId: user.id, category } });
      const source = await tx.categoryBudget.findUnique({ where: key(from) });
      if (!source || source.amount.toNumber() <= amount) {
        throw new Error("That category doesn't have enough room");
      }
      await tx.categoryBudget.update({ where: key(from), data: { amount: { decrement: amount } } });
      await tx.categoryBudget.update({ where: key(to), data: { amount: { increment: amount } } });
    });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    return capError(error);
  }
}

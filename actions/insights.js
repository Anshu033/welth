"use server";

import { auth } from "@clerk/nextjs/server";
import { request } from "@arcjet/next";
import aj from "@/lib/arcjet";
import { getFinanceData } from "@/lib/data";
import { categorySpend, monthTotals, shiftMonth } from "@/lib/finance";
import { categoryName } from "@/lib/format";
import { askGemini, GeminiError } from "@/lib/gemini";

// Gemini writes advice from totals computed here. Only monthly and per-category
// totals are sent: no names, emails, account details or descriptions.
export async function generateAiInsights() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  try {
    const decision = await aj.protect(await request(), { userId, requested: 1 });
    if (decision.isDenied()) return { error: "Too many requests. Please try again later." };

    const { transactions, budget, caps, now } = await getFinanceData();
    const months = [0, -1, -2].map((offset) => {
      const date = shiftMonth(now, offset);
      const { income, expense } = monthTotals(transactions, date);
      return {
        month: date.toLocaleString("en-US", { month: "long", year: "numeric" }),
        income,
        expense,
        byCategory: Object.fromEntries(
          categorySpend(transactions, date).map((c) => [categoryName(c.category), c.amount])
        ),
      };
    });
    if (months.every((m) => !m.income && !m.expense)) {
      return { error: "Add some transactions first, then run the analysis." };
    }

    const text = await askGemini(`
      You are a careful personal finance coach. The first month below is still in progress.
      Data (USD): ${JSON.stringify({ months, monthlyBudget: budget, categoryCaps: caps })}

      Give 3 short, specific, actionable suggestions based only on this data.
      Do not invent merchants, subscriptions, interest rates or figures that are not in the data.
      Respond with only a JSON array: [{"title": "string", "detail": "string"}]
    `);
    const items = JSON.parse(text)
      .filter((i) => typeof i?.title === "string" && typeof i?.detail === "string")
      .slice(0, 4)
      .map((i) => ({ title: i.title, detail: i.detail }));
    if (!items.length) throw new Error("Empty AI response");

    return { items, generatedAt: new Date().toISOString() };
  } catch (error) {
    console.error("AI insights failed:", error);
    if (error instanceof GeminiError) return { error: error.message };
    return { error: "The analysis failed. Please try again." };
  }
}

"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { GoogleGenerativeAI } from "@google/generative-ai";
import aj from "@/lib/arcjet";
import { request } from "@arcjet/next";
import { transactionSchema } from "@/app/lib/schema";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SCAN_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
// Vercel rejects request bodies above ~4.5 MB, so stay safely under it.
const MAX_SCAN_BYTES = 4 * 1024 * 1024;

// Validate on the server too, and keep only the fields a client may set.
function cleanTransaction(data) {
  const parsed = transactionSchema.safeParse({
    ...data,
    amount: String(data?.amount ?? ""),
    date: new Date(data?.date),
    recurringInterval: data?.recurringInterval || undefined,
    description: data?.description ?? undefined,
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const amount = Number(parsed.data.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than 0");
  return {
    ...parsed.data,
    amount,
    recurringInterval: parsed.data.isRecurring ? parsed.data.recurringInterval : null,
  };
}

async function enforceRateLimit(userId) {
  const decision = await aj.protect(await request(), { userId, requested: 1 });
  if (!decision.isDenied()) return;
  throw new Error(
    decision.reason.isRateLimit() ? "Too many requests. Please try again later." : "Request blocked"
  );
}

const serializeAmount = (obj) => ({
  ...obj,
  amount: obj.amount.toNumber(),
});

// Create Transaction
export async function createTransaction(data) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    await enforceRateLimit(userId);
    data = cleanTransaction(data);

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const account = await db.account.findUnique({
      where: {
        id: data.accountId,
        userId: user.id,
      },
    });

    if (!account) {
      throw new Error("Account not found");
    }

    const balanceChange = data.type === "EXPENSE" ? -data.amount : data.amount;

    // Create transaction and update account balance
    const transaction = await db.$transaction(async (tx) => {
      const newTransaction = await tx.transaction.create({
        data: {
          ...data,
          userId: user.id,
          nextRecurringDate:
            data.isRecurring && data.recurringInterval
              ? calculateNextRecurringDate(data.date, data.recurringInterval)
              : null,
        },
      });

      await tx.account.update({
        where: { id: data.accountId },
        data: { balance: { increment: balanceChange } },
      });

      return newTransaction;
    });

    revalidatePath("/", "layout");

    return { success: true, data: serializeAmount(transaction) };
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getTransaction(id) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  const transaction = await db.transaction.findUnique({
    where: {
      id,
      userId: user.id,
    },
  });

  if (!transaction) throw new Error("Transaction not found");

  return serializeAmount(transaction);
}

export async function updateTransaction(id, data) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    data = cleanTransaction(data);

    const original = await db.transaction.findUnique({
      where: { id, userId: user.id },
    });
    if (!original) throw new Error("Transaction not found");

    const target = await db.account.findUnique({
      where: { id: data.accountId, userId: user.id },
    });
    if (!target) throw new Error("Account not found");

    const signed = (type, amount) => (type === "EXPENSE" ? -amount : amount);
    const oldChange = signed(original.type, original.amount.toNumber());
    const newChange = signed(data.type, data.amount);

    const transaction = await db.$transaction(async (tx) => {
      const updated = await tx.transaction.update({
        where: { id, userId: user.id },
        data: {
          ...data,
          nextRecurringDate:
            data.isRecurring && data.recurringInterval
              ? calculateNextRecurringDate(data.date, data.recurringInterval)
              : null,
        },
      });

      // Undo the old effect on the old account, then apply the new one.
      await tx.account.update({
        where: { id: original.accountId },
        data: { balance: { increment: -oldChange } },
      });
      await tx.account.update({
        where: { id: data.accountId },
        data: { balance: { increment: newChange } },
      });

      return updated;
    });

    revalidatePath("/", "layout");

    return { success: true, data: serializeAmount(transaction) };
  } catch (error) {
    throw new Error(error.message);
  }
}

// Get User Transactions
export async function getUserTransactions(query = {}) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const transactions = await db.transaction.findMany({
      where: {
        ...query,
        userId: user.id,
      },
      include: {
        account: true,
      },
      orderBy: {
        date: "desc",
      },
    });

    return { success: true, data: transactions };
  } catch (error) {
    throw new Error(error.message);
  }
}

// Scan Receipt
export async function scanReceipt(formData) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const file = formData.get("file");
  if (!file || typeof file === "string") return { error: "Choose a receipt file first." };
  if (!SCAN_TYPES.includes(file.type)) return { error: "Use a JPG, PNG, WebP, HEIC or PDF file." };
  if (file.size > MAX_SCAN_BYTES) return { error: "The file must be smaller than 4 MB." };

  try {
    await enforceRateLimit(userId);
    // Reading a receipt needs no long reasoning, so ask for the fastest level.
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash",
      generationConfig: { thinkingConfig: { thinkingLevel: "minimal" } },
    });

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    // Convert ArrayBuffer to Base64
    const base64String = Buffer.from(arrayBuffer).toString("base64");

    const prompt = `
      Analyze this receipt image and extract the following information in JSON format:
      - Total amount (just the number)
      - Date (in ISO format)
      - Description or items purchased (brief summary)
      - Merchant/store name
      - Tax amount if printed, and the number of line items
      - Suggested category (one of: housing,transportation,groceries,utilities,entertainment,food,shopping,healthcare,education,personal,travel,insurance,gifts,bills,other-expense )
      
      Only respond with valid JSON in this exact format:
      {
        "amount": number,
        "date": "ISO date string",
        "description": "string",
        "merchantName": "string",
        "category": "string",
        "tax": number or null,
        "lineItems": number
      }

      If its not a recipt, return an empty object
    `;

    const result = await model.generateContent([
      {
        inlineData: {
          data: base64String,
          mimeType: file.type,
        },
      },
      prompt,
    ]);

    const response = await result.response;
    const text = response.text();
    const cleanedText = text.replace(/```(?:json)?\n?/g, "").trim();

    const data = JSON.parse(cleanedText);
    const amount = parseFloat(data.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { error: "No receipt total found. Try a clearer photo." };
    }
    const date = new Date(data.date);
    return {
      amount,
      date: Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10),
      description: data.description || "",
      category: data.category || "other-expense",
      merchantName: data.merchantName || "",
      tax: Number.isFinite(data.tax) ? data.tax : null,
      lineItems: Number.isFinite(data.lineItems) ? data.lineItems : null,
    };
  } catch (error) {
    console.error("Error scanning receipt:", error);
    return { error: "Couldn't read that receipt. Please try again." };
  }
}

// Helper function to calculate next recurring date
function calculateNextRecurringDate(startDate, interval) {
  const date = new Date(startDate);

  switch (interval) {
    case "DAILY":
      date.setDate(date.getDate() + 1);
      break;
    case "WEEKLY":
      date.setDate(date.getDate() + 7);
      break;
    case "MONTHLY":
      date.setMonth(date.getMonth() + 1);
      break;
    case "YEARLY":
      date.setFullYear(date.getFullYear() + 1);
      break;
  }

  return date;
}
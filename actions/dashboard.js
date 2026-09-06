"use server";

import aj from "@/lib/arcjet";
import { db } from "@/lib/prisma";
import { request } from "@arcjet/next";
import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

// Decimal values ko normal number me convert karne ke liye
const serializeTransaction = (obj) => {
  const serialized = { ...obj };

  if (obj.balance !== null && obj.balance !== undefined) {
    serialized.balance = obj.balance.toNumber();
  }

  if (obj.amount !== null && obj.amount !== undefined) {
    serialized.amount = obj.amount.toNumber();
  }

  return serialized;
};

// Get or create user in database
async function getOrCreateUser(userId) {
  const existingUser = await db.user.findUnique({
    where: {
      clerkUserId: userId,
    },
  });

  if (existingUser) {
    return existingUser;
  }

  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("Unauthorized");
  }

  const email = clerkUser.emailAddresses[0]?.emailAddress;

  if (!email) {
    throw new Error("User email not found");
  }

  const user = await db.user.create({
    data: {
      clerkUserId: userId,
      email,
      name:
        `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
        null,
      imageUrl: clerkUser.imageUrl,
    },
  });

  return user;
}

// Get all user accounts
export async function getUserAccounts() {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const user = await getOrCreateUser(userId);

  try {
    const accounts = await db.account.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        _count: {
          select: {
            transactions: true,
          },
        },
      },
    });

    // Serialize accounts before sending to client
    const serializedAccounts = accounts.map(serializeTransaction);

    return serializedAccounts;
  } catch (error) {
    console.error(error.message);
  }
}

// Create new account
export async function createAccount(data) {
  try {
    const { userId } = await auth();

    if (!userId) {
      throw new Error("Unauthorized");
    }

    // Get request data for ArcJet
    const req = await request();

    // Check rate limit
    const decision = await aj.protect(req, {
      userId,
      requested: 1,
    });

    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        const { remaining, reset } = decision.reason;

        console.error({
          code: "RATE_LIMIT_EXCEEDED",
          details: {
            remaining,
            resetInSeconds: reset,
          },
        });

        throw new Error("Too many requests. Please try again later.");
      }

      throw new Error("Request blocked");
    }

    const user = await getOrCreateUser(userId);

    // Convert balance to float before saving
    const balanceFloat = parseFloat(data.balance);

    if (isNaN(balanceFloat)) {
      throw new Error("Invalid balance amount");
    }

    // Check if this is the user's first account
    const existingAccounts = await db.account.findMany({
      where: {
        userId: user.id,
      },
    });

    // First account automatically default hoga
    const shouldBeDefault =
      existingAccounts.length === 0 ? true : data.isDefault;

    // Agar ye account default hai,
    // toh purane default account ko false karo
    if (shouldBeDefault) {
      await db.account.updateMany({
        where: {
          userId: user.id,
          isDefault: true,
        },
        data: {
          isDefault: false,
        },
      });
    }

    // Create new account
    const account = await db.account.create({
      data: {
        ...data,
        balance: balanceFloat,
        userId: user.id,
        isDefault: shouldBeDefault,
      },
    });

    // Serialize account before returning
    const serializedAccount = serializeTransaction(account);

    revalidatePath("/dashboard");

    return {
      success: true,
      data: serializedAccount,
    };
  } catch (error) {
    throw new Error(error.message);
  }
}

// Get Dashboard Data
export async function getDashboardData() {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const user = await getOrCreateUser(userId);

  // Get all user transactions
  const transactions = await db.transaction.findMany({
    where: {
      userId: user.id,
    },
    orderBy: {
      date: "desc",
    },
  });

  return transactions.map(serializeTransaction);
}
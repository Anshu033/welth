import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";

// Find the database row for a Clerk user, creating it on first sign-in.
export async function getOrCreateUser(clerkUserId) {
  const existing = await db.user.findUnique({ where: { clerkUserId } });
  if (existing) return existing;

  const clerkUser = await currentUser();
  if (!clerkUser) throw new Error("Unauthorized");

  const email = clerkUser.emailAddresses[0]?.emailAddress;
  if (!email) throw new Error("User email not found");

  // upsert: the layout and page can both arrive here on the very first visit.
  return db.user.upsert({
    where: { clerkUserId },
    update: {},
    create: {
      clerkUserId,
      email,
      name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || null,
      imageUrl: clerkUser.imageUrl,
    },
  });
}

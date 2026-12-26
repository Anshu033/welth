import { seedTransactions } from "@/actions/seed";

export async function GET() {
  // Seeding deletes and replaces transactions, so it is for local development only.
  if (process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }
  const result = await seedTransactions();
  return Response.json(result);
}
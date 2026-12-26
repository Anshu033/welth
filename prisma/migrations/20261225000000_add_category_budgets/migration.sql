-- Additive migration: creates one new table. No existing table or row is changed.
CREATE TABLE "category_budgets" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "category_budgets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "category_budgets_userId_category_key" ON "category_budgets"("userId", "category");

ALTER TABLE "category_budgets" ADD CONSTRAINT "category_budgets_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Supabase exposes public tables through its REST API. With row level security on
-- and no policies, that API can't read this table. Prisma (table owner) is unaffected.
ALTER TABLE "category_budgets" ENABLE ROW LEVEL SECURITY;

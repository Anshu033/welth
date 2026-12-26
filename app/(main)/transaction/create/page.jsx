import { notFound } from "next/navigation";
import Link from "next/link";
import { getFinanceData } from "@/lib/data";
import { defaultCategories } from "@/data/categories";
import { EmptyState } from "@/components/app/primitives";
import { AddTransactionForm } from "../_components/transaction-form";

export const maxDuration = 60;

export default async function AddTransactionPage({ searchParams }) {
  const { edit } = await searchParams;
  const { accounts, transactions } = await getFinanceData();

  const initialData = edit ? transactions.find((t) => t.id === edit) : null;
  if (edit && !initialData) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h2 className="mb-4 text-headline-md">{edit ? "Edit" : "Add"} Transaction</h2>
      {accounts.length === 0 ? (
        <div className="panel">
          <EmptyState title="Create an account first">
            <Link href="/dashboard" className="text-gold hover:underline">Go to the dashboard</Link>
          </EmptyState>
        </div>
      ) : (
        <AddTransactionForm key={edit ?? "new"} accounts={accounts} categories={defaultCategories} editMode={!!edit} initialData={initialData} />
      )}
    </div>
  );
}

import Link from "next/link";
import { Plus } from "lucide-react";
import { getFinanceData } from "@/lib/data";
import { TransactionTable } from "@/components/app/transaction-table";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Transactions" };

export default async function TransactionsPage({ searchParams }) {
  const { category } = await searchParams;
  const { transactions, accounts } = await getFinanceData();

  return (
    <>
      <div className="flex justify-end">
        <Button asChild variant="outline">
          <Link href="/transaction/create"><Plus className="h-4 w-4" />Add Transaction</Link>
        </Button>
      </div>
      <TransactionTable key={category ?? ""} transactions={transactions} accounts={accounts} initial={{ category }} />
    </>
  );
}

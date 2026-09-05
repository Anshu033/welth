import { getAccountWithTransactions } from "@/actions/accounts";
import { notFound } from "next/navigation";
import { AccountChart } from "../_components/account-chart";
import { TransactionTable } from "../_components/transaction-table";

export default async function AccountPage({ params }) {
  const { id } = await params;

  const accountData = await getAccountWithTransactions(id);

  if (!accountData) {
    notFound();
  }

  const { transactions, ...account } = accountData;

  return (
    <div className="space-y-8 px-5 pt-32 pb-10">
      {/* Account Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight gradient-title capitalize">
            {account.name}
          </h1>

          <p className="text-muted-foreground">
            {account.type.charAt(0) +
              account.type.slice(1).toLowerCase()}{" "}
            Account
          </p>
        </div>

        <div className="text-right pb-2">
          <div className="text-xl sm:text-2xl font-bold">
            ${parseFloat(account.balance).toFixed(2)}
          </div>

          <p className="text-sm text-muted-foreground">
            {account._count.transactions} Transactions
          </p>
        </div>
      </div>

      {/* Transaction Overview */}
      <AccountChart transactions={transactions} />

      {/* Transactions */}
      <TransactionTable transactions={transactions} />
    </div>
  );
}
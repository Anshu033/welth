import { notFound } from "next/navigation";
import { getFinanceData } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { TransactionTable } from "@/components/app/transaction-table";
import { AccountChart } from "../_components/account-chart";

export default async function AccountPage({ params }) {
  const { id } = await params;
  const data = await getFinanceData();
  const account = data.accounts.find((a) => a.id === id);
  if (!account) notFound();

  const transactions = data.transactions.filter((t) => t.accountId === id);

  return (
    <>
      <div className="panel flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-headline-lg">{account.name}</h2>
          <p className="text-body-md text-muted-foreground">{account.type === "SAVINGS" ? "Savings" : "Current"} account{account.isDefault && " • Default"}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-mono-lg">{formatMoney(account.balance)}</p>
          <p className="text-body-sm text-muted-foreground">{transactions.length} transaction{transactions.length === 1 ? "" : "s"}</p>
        </div>
      </div>
      <AccountChart transactions={transactions} />
      <TransactionTable transactions={transactions} accounts={[account]} showSummary={false} />
    </>
  );
}

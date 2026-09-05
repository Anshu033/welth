import { Suspense } from "react";

import { getUserAccounts } from "@/actions/dashboard";
import { getDashboardData } from "@/actions/dashboard";

import { getCurrentBudget } from "@/actions/budget";

import { AccountCard } from "./_components/account-card";

import CreateAccountDrawer from "@/components/create-account-drawer";

import { BudgetProgress } from "./_components/budget-progress";

import { Card, CardContent } from "@/components/ui/card";

import { Plus } from "lucide-react";

import { DashboardOverview } from "./_components/transaction-overview";

export default async function DashboardPage() {
  const [accounts, transactions] = await Promise.all([
    getUserAccounts(),
    getDashboardData(),
  ]);

  const defaultAccount = accounts?.find(
    (account) => account.isDefault
  );

  let budgetData = null;

  if (defaultAccount) {
    budgetData = await getCurrentBudget(defaultAccount.id);
  }

  return (
    <div className="w-[86%] mx-auto space-y-6 px-5 pt-8 pb-10">
      <h1 className="text-4xl font-bold tracking-tight gradient-title">
        Dashboard
      </h1>

      {/* Budget Progress */}
      <BudgetProgress
        initialBudget={budgetData?.budget}
        currentExpenses={budgetData?.currentExpenses || 0}
      />

      {/* Dashboard Overview */}
      <DashboardOverview
        accounts={accounts}
        transactions={transactions || []}
      />

      {/* Accounts Grid */}
      <div className="grid grid-cols-3 gap-4">
        <CreateAccountDrawer>
          <Card className="hover:shadow-md transition-shadow cursor-pointer border-dashed">
            <CardContent className="flex flex-col items-center justify-center h-full pt-5">
              <Plus className="h-10 w-10 mb-2 text-gray-500" />

              <p className="text-sm font-medium text-gray-500">
                Add New Account
              </p>
            </CardContent>
          </Card>
        </CreateAccountDrawer>

        {accounts.length > 0 &&
          accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
            />
          ))}
      </div>
    </div>
  );
}
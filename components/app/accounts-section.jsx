"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Wallet } from "lucide-react";
import { toast } from "sonner";
import CreateAccountDrawer from "@/components/create-account-drawer";
import { updateDefaultAccount } from "@/actions/accounts";
import { Switch } from "@/components/ui/switch";
import { IconTile } from "./primitives";
import { formatMoney } from "@/lib/format";

export function AccountsSection({ accounts }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(null);

  const makeDefault = (account) => {
    if (account.isDefault) {
      toast.warning("You need at least one default account");
      return;
    }
    setBusy(account.id);
    startTransition(async () => {
      const result = await updateDefaultAccount(account.id);
      if (result.success) {
        toast.success(`${account.name} is now your default account`);
        router.refresh();
      } else {
        toast.error(result.error || "Couldn't update the default account");
      }
    });
  };

  return (
    <section className="panel flex flex-col gap-4">
      <h3 className="text-title-lg">Accounts</h3>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {accounts.map((account) => (
          <div key={account.id} className="flex flex-col gap-3 rounded-md border border-border bg-shell p-4">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/account/${account.id}`} className="flex min-w-0 items-center gap-2 hover:text-gold">
                <IconTile icon={Wallet} />
                <span className="truncate text-title-md">{account.name}</span>
              </Link>
              <Switch
                checked={account.isDefault}
                onCheckedChange={() => makeDefault(account)}
                disabled={pending && busy === account.id}
                aria-label={`Use ${account.name} as default account`}
              />
            </div>
            <Link href={`/account/${account.id}`} className="block">
              <p className="font-mono text-headline-md">{formatMoney(account.balance)}</p>
              <p className="text-body-sm text-muted-foreground">
                {account.type === "SAVINGS" ? "Savings" : "Current"} • {account.transactionCount} transaction{account.transactionCount === 1 ? "" : "s"}{account.isDefault && " • Default"}
              </p>
            </Link>
          </div>
        ))}
        <CreateAccountDrawer>
          <button type="button" className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-label-lg text-muted-foreground hover:border-primary hover:text-gold">
            <Plus className="h-6 w-6" />
            Add new account
          </button>
        </CreateAccountDrawer>
      </div>
    </section>
  );
}

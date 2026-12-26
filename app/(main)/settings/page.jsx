import { UserProfile } from "@clerk/nextjs";
import { getFinanceData } from "@/lib/data";
import { AccountsSection } from "@/components/app/accounts-section";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { accounts } = await getFinanceData();

  return (
    <>
      <AccountsSection accounts={accounts} />
      <section className="flex w-full min-w-0 flex-col gap-4">
        <h3 className="text-title-lg">Profile & security</h3>
        <div className="max-w-full overflow-x-auto">
          <UserProfile routing="hash" />
        </div>
      </section>
    </>
  );
}

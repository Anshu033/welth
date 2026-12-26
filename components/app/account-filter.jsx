"use client";

import { useRouter } from "next/navigation";

export function AccountFilter({ accounts, value }) {
  const router = useRouter();
  return (
    <select
      aria-label="Filter dashboard by account"
      className="control !h-9 !w-auto max-w-48 !text-label-md"
      value={value}
      onChange={(e) => router.push(e.target.value ? `/dashboard?account=${e.target.value}` : "/dashboard")}
    >
      <option value="">All accounts</option>
      {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
}

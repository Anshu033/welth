import { getFinanceData } from "@/lib/data";
import { ReceiptScannerView } from "@/components/app/receipt-scanner";

export const metadata = { title: "Receipt Scanner" };
// Gemini can take longer than Vercel's default function time limit.
export const maxDuration = 60;

export default async function ScannerPage() {
  const { accounts } = await getFinanceData();
  return <ReceiptScannerView accounts={accounts} />;
}

import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { clerkAppearance } from "@/lib/clerk-appearance";

export const metadata = {
  title: { default: "Welth — AI-Powered Personal Finance", template: "%s — Welth" },
  description: "Track accounts, scan receipts, manage budgets and understand your spending.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en" className="dark">
        <body>
          {children}
          <Toaster richColors theme="dark" position="bottom-right" />
        </body>
      </html>
    </ClerkProvider>
  );
}

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/primitives";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo />
      <p className="font-mono text-display text-primary">404</p>
      <h1 className="text-headline-md">Page not found</h1>
      <p className="text-body-md text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Button asChild><Link href="/">Return home</Link></Button>
    </div>
  );
}

"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/primitives";

export default function Error({ reset }) {
  return (
    <div className="panel">
      <EmptyState icon={AlertTriangle} title="This page couldn't load">
        <p className="mb-4">Your data is safe. Check your connection and try again.</p>
        <Button onClick={reset}>Try again</Button>
      </EmptyState>
    </div>
  );
}

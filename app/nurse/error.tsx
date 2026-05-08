"use client";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
export default function NurseError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBoundary error={error} reset={reset} portalName="the nurse portal" />;
}

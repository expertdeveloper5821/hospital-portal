"use client";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
export default function PatientError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBoundary error={error} reset={reset} portalName="your patient portal" />;
}

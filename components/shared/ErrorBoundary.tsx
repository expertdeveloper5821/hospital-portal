"use client";

import { AlertTriangle } from "lucide-react";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
  portalName?: string;
}

export default function ErrorBoundary({ error, reset, portalName = "this page" }: ErrorBoundaryProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
        <AlertTriangle className="w-7 h-7 text-red-500" />
      </div>
      <div className="space-y-1 max-w-sm">
        <p className="text-sm font-semibold text-gray-900">Something went wrong</p>
        <p className="text-xs text-gray-400">
          An unexpected error occurred while loading {portalName}.
          {error.digest && <span className="block font-mono mt-1 text-gray-300">Ref: {error.digest}</span>}
        </p>
      </div>
      <button
        onClick={reset}
        className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}

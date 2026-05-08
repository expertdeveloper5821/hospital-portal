import { cn } from "@/lib/utils";

const STATUS_MAP: Record<string, string> = {
  // Appointments
  PENDING:          "bg-blue-100 text-blue-700 border-blue-200",
  CONFIRMED:        "bg-green-100 text-green-700 border-green-200",
  COMPLETED:        "bg-gray-100 text-gray-600 border-gray-200",
  CANCELLED:        "bg-red-100 text-red-600 border-red-200",
  NO_SHOW:          "bg-orange-100 text-orange-700 border-orange-200",
  // Bills
  PAID:             "bg-green-100 text-green-700 border-green-200",
  PARTIALLY_PAID:   "bg-blue-100 text-blue-700 border-blue-200",
  // Lab / Prescription
  PROCESSING:       "bg-blue-100 text-blue-700 border-blue-200",
  COLLECTED:        "bg-purple-100 text-purple-700 border-purple-200",
  FULFILLED:        "bg-green-100 text-green-700 border-green-200",
  PARTIAL:          "bg-amber-100 text-amber-700 border-amber-200",
  // Vitals
  CRITICAL:         "bg-red-100 text-red-700 border-red-200",
  ABNORMAL:         "bg-amber-100 text-amber-700 border-amber-200",
  NORMAL:           "bg-green-100 text-green-700 border-green-200",
  // Generic
  ACTIVE:           "bg-green-100 text-green-700 border-green-200",
  INACTIVE:         "bg-gray-100 text-gray-500 border-gray-200",
  AVAILABLE:        "bg-emerald-100 text-emerald-700 border-emerald-200",
  OCCUPIED:         "bg-blue-100 text-blue-700 border-blue-200",
  MAINTENANCE:      "bg-red-100 text-red-600 border-red-200",
};

const DEFAULT_STYLE = "bg-gray-100 text-gray-600 border-gray-200";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_MAP[status] ?? DEFAULT_STYLE;
  const label = status.replace(/_/g, " ");

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border",
        style,
        className
      )}
    >
      {label}
    </span>
  );
}

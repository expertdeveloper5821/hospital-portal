interface LoadingSkeletonProps {
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  className?: string;
}

export default function LoadingSkeleton({ rows = 5, columns = 4, showHeader = true, className }: LoadingSkeletonProps) {
  return (
    <div className={`border border-gray-100 rounded-2xl overflow-hidden bg-white ${className ?? ""}`}>
      {showHeader && (
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((_, i) => (
            <div key={i} className="h-3 bg-gray-200 rounded-full animate-pulse" style={{ width: `${60 + (i % 3) * 15}%` }} />
          ))}
        </div>
      )}
      <div className="divide-y divide-gray-50">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="px-4 py-3.5 grid gap-4"
            style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
          >
            {Array.from({ length: columns }).map((_, colIdx) => (
              <div
                key={colIdx}
                className="h-3.5 bg-gray-100 rounded-full animate-pulse"
                style={{
                  width: `${50 + ((rowIdx + colIdx) % 4) * 12}%`,
                  animationDelay: `${(rowIdx * columns + colIdx) * 50}ms`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { Printer } from "lucide-react";

interface PrintWrapperProps {
  children: React.ReactNode;
  className?: string;
  showPrintButton?: boolean;
}

export default function PrintWrapper({ children, className, showPrintButton = false }: PrintWrapperProps) {
  useEffect(() => {
    const style = document.createElement("style");
    style.setAttribute("data-print-wrapper", "true");
    style.textContent = `
      @media print {
        body { visibility: hidden; }
        .print-content, .print-content * { visibility: visible; }
        .print-content {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
        }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div className={`print-content ${className ?? ""}`}>
      {showPrintButton && (
        <div className="flex justify-end mb-4 print:hidden">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold rounded-xl transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      )}
      {children}
    </div>
  );
}

"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  onCheckedChange?: (checked: boolean) => void;
}

const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, onCheckedChange, onChange, checked, disabled, ...props }, ref) => (
    <label
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full",
        disabled && "cursor-not-allowed opacity-50",
        className
      )}
    >
      <input
        type="checkbox"
        ref={ref}
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => {
          onChange?.(e);
          onCheckedChange?.(e.target.checked);
        }}
        {...props}
      />
      <span
        className={cn(
          "absolute inset-0 rounded-full transition-colors duration-200",
          "bg-input peer-checked:bg-primary"
        )}
      />
      <span
        className={cn(
          "absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200",
          "peer-checked:translate-x-4"
        )}
      />
    </label>
  )
);
Switch.displayName = "Switch";

export { Switch };

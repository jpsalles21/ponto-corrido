"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: "sm" | "md";
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = "sm",
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={cn(
        "no-scrollbar inline-flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-md border border-[#E6E3DB] bg-[#F2F0EA] p-0.5",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] font-medium transition-colors duration-150",
              size === "sm" ? "px-2.5 py-1 text-[12px]" : "px-3 py-1.5 text-[13px]",
              active ? "text-[#141413]" : "text-[#66645E] hover:text-[#141413]"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 520, damping: 42 }}
                className="absolute inset-0 rounded-[4px] bg-white shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

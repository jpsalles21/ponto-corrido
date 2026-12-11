"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomSelectOption<T extends string | number> {
  value: T;
  label: string;
  sublabel?: string;
  iconUrl?: string;
}

interface CustomSelectProps<T extends string | number> {
  options: CustomSelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: "left" | "right";
  triggerClassName?: string;
  menuClassName?: string;
  compact?: boolean;
}

export function CustomSelect<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  searchable = false,
  searchPlaceholder = "Buscar...",
  align = "left",
  triggerClassName,
  menuClassName,
  compact = false,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? options[0],
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    if (searchable) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, searchable]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex cursor-pointer items-center justify-between gap-2 rounded-md border border-[#E6E3DB] bg-white text-[#141413] transition-colors hover:border-[#C7C3B8] focus:border-[#141413] focus:outline-none",
          compact ? "h-8 px-2.5 text-[12.5px]" : "h-9 px-3 text-[13px]",
          open && "border-[#141413]",
          triggerClassName
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.iconUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={selected.iconUrl}
              alt=""
              className="h-4 w-4 shrink-0 object-contain"
            />
          )}
          <span className="truncate font-medium">{selected?.label}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-[#8A877F] transition-transform duration-150",
            open && "rotate-180 text-[#141413]"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            role="listbox"
            className={cn(
              "absolute z-50 mt-1.5 min-w-[160px] overflow-hidden rounded-lg border border-[#DDD9CE] bg-white shadow-[0_12px_32px_rgba(20,20,19,0.12)]",
              align === "right" ? "right-0" : "left-0",
              menuClassName
            )}
          >
            {searchable && (
              <div className="border-b border-[#EFECE5] p-2">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8A877F]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="h-7 w-full rounded-[4px] bg-[#F7F6F2] pl-8 pr-2 text-[12px] text-[#141413] placeholder:text-[#9A978F] outline-none"
                  />
                </div>
              </div>
            )}

            <div className="max-h-64 overflow-y-auto p-1">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-4 text-center text-[12px] text-[#8A877F]">
                  Nenhum resultado
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-[13px] transition-colors",
                        isSelected
                          ? "bg-[#141413] font-medium text-[#FAF9F6]"
                          : "text-[#141413] hover:bg-[#F2F0EA]"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {opt.iconUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={opt.iconUrl}
                            alt=""
                            className="h-4 w-4 shrink-0 object-contain"
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span
                            className={cn(
                              "font-mono text-[10.5px]",
                              isSelected ? "text-[#FAF9F6]/70" : "text-[#8A877F]"
                            )}
                          >
                            {opt.sublabel}
                          </span>
                        )}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

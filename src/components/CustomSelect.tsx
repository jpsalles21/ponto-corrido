"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    minWidth: number;
    openUpward: boolean;
  }>({ top: 0, left: 0, minWidth: 160, openUpward: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = menuRef.current?.offsetWidth ?? Math.max(rect.width, 160);
    const estimatedHeight = searchable ? 310 : 265;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    let left = align === "right" ? rect.right - menuWidth : rect.left;
    const margin = 8;
    if (left + menuWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - menuWidth - margin);
    }
    if (left < margin) left = margin;

    const top = openUpward ? Math.max(margin, rect.top - 6) : rect.bottom + 6;
    setCoords({
      top,
      left,
      minWidth: Math.max(rect.width, 140),
      openUpward,
    });
  }, [align, searchable]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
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

  const menu = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: coords.openUpward ? 4 : -4, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: coords.openUpward ? 4 : -4, scale: 0.985 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          role="listbox"
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            minWidth: coords.minWidth,
            transformOrigin: coords.openUpward ? "bottom center" : "top center",
            transform: coords.openUpward ? "translateY(-100%)" : undefined,
          }}
          className={cn(
            "z-[100] overflow-hidden rounded-lg border border-[#DDD9CE] bg-white shadow-[0_12px_32px_rgba(20,20,19,0.16)]",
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
  );

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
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

      {mounted && createPortal(menu, document.body)}
    </div>
  );
}

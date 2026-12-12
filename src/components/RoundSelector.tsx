"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Grid3X3, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoundSelectorProps {
  round: number;
  totalRounds: number;
  onChange: (round: number) => void;
  showPlay?: boolean;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export function RoundSelector({
  round,
  totalRounds,
  onChange,
  showPlay = false,
  isPlaying = false,
  onTogglePlay,
  subtitle,
  rightSlot,
}: RoundSelectorProps) {
  const [gridOpen, setGridOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUpward: boolean }>({
    top: 0,
    left: 0,
    openUpward: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = 276;
    const popHeight = 260;
    const margin = 8;

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < popHeight && rect.top > spaceBelow;

    let left = rect.left;
    if (left + popWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popWidth - margin);
    }
    if (left < margin) left = margin;

    const top = openUpward ? Math.max(margin, rect.top - 6) : rect.bottom + 6;
    setCoords({ top, left, openUpward });
  }, []);

  useLayoutEffect(() => {
    if (!gridOpen) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [gridOpen, updatePosition]);

  useEffect(() => {
    if (!gridOpen) return;
    const handleDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setGridOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGridOpen(false);
    };
    document.addEventListener("mousedown", handleDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [gridOpen]);

  const rounds = Array.from({ length: totalRounds }, (_, i) => i + 1);
  const progress = totalRounds > 1 ? ((round - 1) / (totalRounds - 1)) * 100 : 100;

  const popover = (
    <AnimatePresence>
      {gridOpen && (
        <motion.div
          ref={popoverRef}
          initial={{ opacity: 0, y: coords.openUpward ? 4 : -4, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: coords.openUpward ? 4 : -4, scale: 0.985 }}
          transition={{ duration: 0.14 }}
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            transform: coords.openUpward ? "translateY(-100%)" : undefined,
          }}
          className="z-[100] w-[276px] rounded-lg border border-[#DDD9CE] bg-white p-2.5 shadow-[0_12px_32px_rgba(20,20,19,0.16)]"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
              Ir para a rodada
            </span>
            <div className="flex gap-1">
              {[
                { r: 19, label: "1ºT" },
                { r: totalRounds, label: "Final" },
              ].map((q) => (
                <button
                  key={q.r}
                  type="button"
                  onClick={() => {
                    onChange(q.r);
                    setGridOpen(false);
                  }}
                  className="font-mono cursor-pointer rounded bg-[#F2F0EA] px-1.5 py-0.5 text-[10px] font-medium text-[#141413] hover:bg-[#141413] hover:text-white"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {rounds.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  onChange(r);
                  setGridOpen(false);
                }}
                className={cn(
                  "font-mono tabular-nums h-8 cursor-pointer rounded-[4px] text-[12px] font-medium transition-colors",
                  r === round
                    ? "bg-[#141413] font-semibold text-[#FAF9F6]"
                    : r > 38
                    ? "bg-[#2A9D8F]/15 text-[#141413] hover:bg-[#2A9D8F]/30"
                    : "bg-[#F7F6F2] text-[#141413] hover:bg-[#E6E3DB]"
                )}
              >
                {r > 38 ? `P${r - 38}` : r}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="space-y-3.5">
      {/* Top Row: Stepper + Round Title + Optional Right Slot */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            {showPlay && onTogglePlay && (
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? "Pausar evolução" : "Reproduzir rodadas"}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-[#141413] text-[#FAF9F6] transition-colors hover:bg-[#2E2D2A]"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="ml-0.5 h-3.5 w-3.5" />
                )}
              </button>
            )}

            <button
              type="button"
              disabled={round <= 1}
              onClick={() => onChange(Math.max(1, round - 1))}
              aria-label="Rodada anterior"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-white text-[#141413] transition-colors hover:bg-[#F2F0EA] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Direct Round Picker Popover (Portal) */}
            <div className="relative">
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setGridOpen((v) => !v)}
                className={cn(
                  "font-mono tabular-nums inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DB] bg-white px-2.5 text-[13px] font-semibold text-[#141413] transition-colors hover:border-[#141413]",
                  gridOpen && "border-[#141413]"
                )}
              >
                <Grid3X3 className="h-3.5 w-3.5 text-[#8A877F]" />
                <span>
                  Rodada {String(round).padStart(2, "0")}
                  <span className="font-normal text-[#8A877F]">/{totalRounds}</span>
                </span>
              </button>

              {mounted && createPortal(popover, document.body)}
            </div>

            <button
              type="button"
              disabled={round >= totalRounds}
              onClick={() => onChange(Math.min(totalRounds, round + 1))}
              aria-label="Próxima rodada"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-white text-[#141413] transition-colors hover:bg-[#F2F0EA] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {subtitle && <p className="text-[12.5px] text-[#66645E]">{subtitle}</p>}
        </div>

        {rightSlot}
      </div>

      {/* Synchronized Slider + Numbered Tick Ruler underneath every point */}
      <div className="select-none pt-1">
        <div className="px-[7px]">
          <input
            type="range"
            min={1}
            max={totalRounds}
            value={round}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-label="Selecionar rodada"
            className="editorial-slider"
            style={{
              background: `linear-gradient(to right, #141413 0%, #141413 ${progress}%, #DEDBD2 ${progress}%, #DEDBD2 100%)`,
            }}
          />
        </div>

        {/* Desktop: Every single round number aligned right beneath its slider stop */}
        <div className="mt-1.5 hidden items-start justify-between md:flex">
          {rounds.map((r) => {
            const isSelected = r === round;
            const isMilestone = r === 1 || r === 19 || r === totalRounds;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onChange(r)}
                title={`Rodada ${r}`}
                className="group flex w-[18px] cursor-pointer flex-col items-center gap-0.5 py-0.5 focus:outline-none"
              >
                <span
                  className={cn(
                    "h-1.5 w-[1px] transition-colors",
                    isSelected
                      ? "h-2 w-[2px] bg-[#141413]"
                      : isMilestone
                      ? "bg-[#8A877F]"
                      : "bg-[#D4D0C5] group-hover:bg-[#141413]"
                  )}
                />
                <span
                  className={cn(
                    "font-mono tabular-nums text-[9.5px] leading-none transition-colors",
                    isSelected
                      ? "font-semibold text-[#141413]"
                      : isMilestone || r > 38
                      ? "font-medium text-[#66645E] group-hover:text-[#141413]"
                      : "text-[#A39F95] group-hover:text-[#141413]"
                  )}
                >
                  {r > 38 ? `P${r - 38}` : r}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mobile: Key milestone ticks */}
        <div className="font-mono tabular-nums mt-2 flex items-center justify-between text-[10.5px] text-[#8A877F] md:hidden">
          {[1, 10, 19, 28, totalRounds].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChange(r)}
              className={cn(
                "cursor-pointer rounded px-1.5 py-0.5",
                round === r && "bg-[#141413] font-semibold text-white"
              )}
            >
              R{r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

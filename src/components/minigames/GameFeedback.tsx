"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Flame, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export const WRONG_SHAKE = {
  x: [0, -5, 5, -3, 3, 0],
  transition: { duration: 0.32 },
};

export const RIGHT_POP = {
  scale: [1, 1.025, 1],
  transition: { duration: 0.28, ease: EASE_EDITORIAL },
};

export function StreakBadge({
  streak,
  label = "Sequência",
}: {
  streak: number;
  label?: string;
}) {
  const hot = streak >= 3;
  return (
    <motion.div
      key={streak}
      initial={streak > 0 ? { scale: 0.9, opacity: 0.7 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 460, damping: 24 }}
      className={cn(
        "font-mono tabular-nums inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
        hot
          ? "border-[#146C43]/30 bg-[#146C43]/10 text-[#146C43]"
          : "border-[#E6E3DB] bg-white text-[#66645E]"
      )}
    >
      {hot && <Flame className="h-3.5 w-3.5 text-[#146C43]" />}
      <span>{label}:</span>
      <strong className={hot ? "text-[#146C43]" : "text-[#141413]"}>{streak}</strong>
    </motion.div>
  );
}

export function FeedbackBanner({
  status,
  title,
  detail,
  actionLabel,
  onAction,
}: {
  status: "correct" | "wrong";
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const isCorrect = status === "correct";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.985 }}
      transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
      className={cn(
        "flex flex-col gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between",
        isCorrect
          ? "border-[#146C43]/35 bg-[#146C43]/10"
          : "border-[#B91C1C]/30 bg-[#FEE2E2]"
      )}
    >
      <div className="flex items-start gap-3">
        <div className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
          {isCorrect && (
            <motion.span
              initial={{ scale: 0.6, opacity: 0.7 }}
              animate={{ scale: 1.65, opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#146C43]"
            />
          )}
          <motion.span
            initial={{ scale: 0.5, rotate: isCorrect ? -14 : 10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 20 }}
          >
            {isCorrect ? (
              <CheckCircle2 className="h-5 w-5 text-[#146C43]" />
            ) : (
              <XCircle className="h-5 w-5 text-[#B91C1C]" />
            )}
          </motion.span>
        </div>

        <div className="min-w-0">
          <p
            className={cn(
              "text-[14px] font-semibold leading-tight",
              isCorrect ? "text-[#0F5132]" : "text-[#991B1B]"
            )}
          >
            {title}
          </p>
          {detail && (
            <p className="mt-0.5 text-[12px] leading-snug text-[#66645E]">{detail}</p>
          )}
        </div>
      </div>

      {actionLabel && onAction && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={onAction}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#2E2D2A]"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </motion.button>
      )}
    </motion.div>
  );
}

export function RoundStage({
  roundKey,
  children,
}: {
  roundKey: string | number;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={roundKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { getCompetition, getSeason, TEAMS_BY_ID } from "@/lib/data-loader";
import { computeStandings } from "@/lib/standings";
import type { ZoneType } from "@/lib/types";
import { cn, formatDecimal } from "@/lib/utils";
import { ClinchBadge } from "./ClinchBadge";
import { ClubBadge } from "./ClubBadge";

const ZONE_BAR: Record<ZoneType, string> = {
  champion: "bg-[#B47B00]",
  promotion: "bg-[#146C43]",
  playoffs: "bg-[#2A9D8F]",
  libertadores: "bg-[#146C43]",
  "pre-libertadores": "bg-[#2A9D8F]",
  "sul-americana": "bg-[#2B6CB0]",
  rebaixamento: "bg-[#B91C1C]",
  neutral: "bg-transparent",
};

interface StandingsModalProps {
  open: boolean;
  onClose: () => void;
  competitionId: string;
  year: number;
  initialRound: number;
  highlightTeamId?: string;
}

export function StandingsModal({
  open,
  onClose,
  competitionId,
  year,
  initialRound,
  highlightTeamId,
}: StandingsModalProps) {
  const [round, setRound] = useState(initialRound);

  useEffect(() => {
    setRound(initialRound);
  }, [initialRound, year, competitionId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  const season = useMemo(() => getSeason(year, competitionId), [year, competitionId]);
  const competition = useMemo(() => getCompetition(competitionId), [competitionId]);
  const standings = useMemo(() => {
    if (!season) return [];
    return computeStandings(season, round, "cumulative");
  }, [season, round]);

  const fullUrl = `/?divisao=${competitionId}&ano=${year}&rodada=${round}`;

  return (
    <AnimatePresence>
      {open && season && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Classificação ${year} - Rodada ${round}`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
          />

          {/* Dialog Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] shadow-[0_24px_64px_rgba(20,20,19,0.22)]"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DB] bg-white px-5 py-3.5">
              <div className="flex items-center gap-3">
                {competition?.logo && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={competition.logo}
                    alt={competition.shortName}
                    className="h-7 w-7 object-contain"
                  />
                )}
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#8A877F]">
                    {competition?.shortName ?? "Brasileirão"} · {year}
                  </p>
                  <h3 className="font-serif text-[21px] font-medium leading-tight text-[#141413]">
                    Classificação na {round}ª rodada
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 rounded-md border border-[#E6E3DB] bg-[#FAF9F6] p-0.5">
                  <button
                    type="button"
                    disabled={round <= 1}
                    onClick={() => setRound((r) => Math.max(1, r - 1))}
                    aria-label="Rodada anterior"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] text-[#141413] hover:bg-white disabled:opacity-30"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono tabular-nums px-2 text-[12px] font-semibold text-[#141413]">
                    R{String(round).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    disabled={round >= season.totalRounds}
                    onClick={() => setRound((r) => Math.min(season.totalRounds, r + 1))}
                    aria-label="Próxima rodada"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] text-[#141413] hover:bg-white disabled:opacity-30"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Link
                  href={fullUrl}
                  onClick={onClose}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E6E3DB] bg-white px-2.5 text-[12px] font-medium text-[#141413] transition-colors hover:border-[#141413]"
                >
                  Abrir completa
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar modal"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#66645E] transition-colors hover:bg-[#F2F0EA] hover:text-[#141413]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Standings Table */}
            <div className="overflow-y-auto bg-white">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#66645E]">
                  <tr>
                    <th className="w-10 py-2.5 pl-4 pr-1">#</th>
                    <th className="px-2 py-2.5">Clube</th>
                    <th className="px-2 py-2.5 text-right font-semibold text-[#141413]">Pts</th>
                    <th className="px-2 py-2.5 text-right">J</th>
                    <th className="px-2 py-2.5 text-right">V</th>
                    <th className="px-2 py-2.5 text-right">E</th>
                    <th className="px-2 py-2.5 text-right">D</th>
                    <th className="hidden px-2 py-2.5 text-right sm:table-cell">GP</th>
                    <th className="hidden px-2 py-2.5 text-right sm:table-cell">GC</th>
                    <th className="px-2 py-2.5 text-right">SG</th>
                    <th className="py-2.5 pl-2 pr-4 text-right">%</th>
                  </tr>
                </thead>
                <LayoutGroup id={`modal-standings-${competitionId}-${year}`}>
                  <tbody className="divide-y divide-[#EFECE5] text-[13px]">
                    {standings.map((row) => {
                      const team = TEAMS_BY_ID[row.teamId];
                      if (!team) return null;
                      const isFocus = highlightTeamId === row.teamId;

                      return (
                        <motion.tr
                          key={row.teamId}
                          layout="position"
                          transition={{
                            layout: { type: "spring", stiffness: 360, damping: 34, mass: 0.9 },
                          }}
                          className={cn(
                            "bg-white transition-colors hover:bg-[#F7F6F2]",
                            isFocus && "bg-[#146C43]/[0.08] font-medium hover:bg-[#146C43]/[0.11]"
                          )}
                        >
                        <td className="relative py-2 pl-4 pr-1">
                          <span
                            className={cn(
                              "absolute bottom-0 left-0 top-0 w-[3px]",
                              ZONE_BAR[row.zone]
                            )}
                          />
                          <span className="font-mono tabular-nums text-[12px] text-[#66645E]">
                            {row.position}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <Link
                            href={`/times/${row.teamId}?divisao=${competitionId}`}
                            onClick={onClose}
                            className="inline-flex items-center gap-2 text-[#141413] hover:text-[#146C43]"
                          >
                            <ClubBadge team={team} size="xs" />
                            <span className={cn(isFocus && "font-semibold")}>
                              {team.shortName}
                            </span>
                            {row.clinch && <ClinchBadge clinch={row.clinch} />}
                          </Link>
                        </td>
                        <td className="font-mono tabular-nums px-2 py-2 text-right font-semibold text-[#141413]">
                          {row.points}
                        </td>
                        <td className="font-mono tabular-nums px-2 py-2 text-right text-[12px] text-[#66645E]">
                          {row.played}
                        </td>
                        <td className="font-mono tabular-nums px-2 py-2 text-right text-[12px] text-[#66645E]">
                          {row.wins}
                        </td>
                        <td className="font-mono tabular-nums px-2 py-2 text-right text-[12px] text-[#66645E]">
                          {row.draws}
                        </td>
                        <td className="font-mono tabular-nums px-2 py-2 text-right text-[12px] text-[#66645E]">
                          {row.losses}
                        </td>
                        <td className="font-mono tabular-nums hidden px-2 py-2 text-right text-[12px] text-[#66645E] sm:table-cell">
                          {row.goalsFor}
                        </td>
                        <td className="font-mono tabular-nums hidden px-2 py-2 text-right text-[12px] text-[#66645E] sm:table-cell">
                          {row.goalsAgainst}
                        </td>
                        <td
                          className={cn(
                            "font-mono tabular-nums px-2 py-2 text-right text-[12px] font-medium",
                            row.goalDiff > 0
                              ? "text-[#146C43]"
                              : row.goalDiff < 0
                              ? "text-[#B91C1C]"
                              : "text-[#66645E]"
                          )}
                        >
                          {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                        </td>
                        <td className="font-mono tabular-nums py-2 pl-2 pr-4 text-right text-[12px] text-[#66645E]">
                          {formatDecimal(row.efficiency, 0)}%
                        </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </LayoutGroup>
              </table>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

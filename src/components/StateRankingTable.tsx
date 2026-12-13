"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronRight, X } from "lucide-react";
import { TEAMS_BY_ID } from "@/lib/data-loader";
import type { StateRankingRow } from "@/lib/types";
import { cn, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { StateFlag } from "./StateFlag";

const STATE_NAMES: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AM: "Amazonas",
  AP: "Amapá",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MG: "Minas Gerais",
  MS: "Mato Grosso do Sul",
  MT: "Mato Grosso",
  PA: "Pará",
  PB: "Paraíba",
  PE: "Pernambuco",
  PI: "Piauí",
  PR: "Paraná",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RO: "Rondônia",
  RR: "Roraima",
  RS: "Rio Grande do Sul",
  SC: "Santa Catarina",
  SE: "Sergipe",
  SP: "São Paulo",
  TO: "Tocantins",
};

type StateSortKey =
  | "avgPointsPerParticipation"
  | "efficiency"
  | "points"
  | "titles"
  | "participations"
  | "clubsCount"
  | "avgGoalsForPerMatch"
  | "avgGoalsAgainstPerMatch"
  | "avgPosition"
  | "g4Count"
  | "z4Count";

interface StateRankingTableProps {
  rows: StateRankingRow[];
  competitionId: string;
}

export function StateRankingTable({ rows, competitionId }: StateRankingTableProps) {
  const [sortKey, setSortKey] = useState<StateSortKey>("avgPointsPerParticipation");
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedStateCode, setSelectedStateCode] = useState<string | null>(null);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [rows, sortKey, sortAsc]);

  const selectedState = useMemo(
    () => rows.find((r) => r.state === selectedStateCode) ?? null,
    [rows, selectedStateCode]
  );

  useEffect(() => {
    if (!selectedState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedStateCode(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedState]);

  const handleSort = (key: StateSortKey) => {
    if (sortKey === key) {
      setSortAsc((p) => !p);
    } else {
      setSortKey(key);
      setSortAsc(key === "avgPosition" || key === "avgGoalsAgainstPerMatch");
    }
  };

  const SortTh = ({
    field,
    label,
    className,
  }: {
    field: StateSortKey;
    label: string;
    className?: string;
  }) => {
    const active = sortKey === field;
    return (
      <th className={cn("px-2.5 py-3 text-right", className)}>
        <button
          type="button"
          onClick={() => handleSort(field)}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 uppercase transition-colors hover:text-[#141413]",
            active ? "font-semibold text-[#146C43]" : "text-[#66645E]"
          )}
        >
          {label}
          {active &&
            (sortAsc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
        </button>
      </th>
    );
  };

  const top3 = sorted.slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Top 3 States Podium (No single club logo — click opens state breakdown) */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {top3.map((st, i) => {
            const fullName = STATE_NAMES[st.state] ?? st.state;
            return (
              <button
                key={st.state}
                type="button"
                onClick={() => setSelectedStateCode(st.state)}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#E6E3DB] bg-white p-4.5 text-left transition-all hover:border-[#141413]/40 hover:bg-[#FAF9F6]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[12px] font-semibold text-[#8A877F]">
                      {i + 1}º
                    </span>
                    <StateFlag state={st.state} size="md" showCode={false} />
                    <div className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                        {fullName}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#8A877F]">
                        {st.state} · {st.clubsCount}{" "}
                        {st.clubsCount === 1 ? "clube" : "clubes"}
                      </span>
                    </div>
                  </div>
                  {st.titles > 0 && (
                    <span className="font-mono shrink-0 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                      {st.titles} {st.titles === 1 ? "título" : "títulos"}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <span className="font-serif tabular-nums text-[32px] font-medium leading-none text-[#141413]">
                      {formatDecimal(st.avgPointsPerParticipation, 1)}
                    </span>
                    <span className="font-mono ml-1.5 text-[11px] text-[#8A877F]">
                      pts / temp
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                    {formatDecimal(st.efficiency, 1)}%
                  </span>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-[#EFECE5] pt-2.5 text-[11.5px] text-[#66645E]">
                  <span className="font-mono tabular-nums">
                    {st.participations} part. · Pos. {formatDecimal(st.avgPosition, 1)}º
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-medium text-[#146C43]">
                    Ver clubes
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Full States Table */}
      <div className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE5] bg-[#F7F6F2] px-4 py-2.5">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#66645E]">
            {sorted.length} unidades federativas
          </span>
          <span className="font-mono text-[10.5px] text-[#8A877F]">
            Clique em qualquer estado para ver os clubes que formaram os números
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium tracking-[0.05em] text-[#66645E] sm:text-[10.5px] sm:tracking-[0.06em]">
                <th className="w-8 py-2.5 pl-3 pr-1 uppercase sm:w-10 sm:py-3 sm:pl-4">#</th>
                <th className="px-1.5 py-2.5 uppercase sm:px-2.5 sm:py-3">Estado</th>
                <SortTh field="clubsCount" label="Clubes" className="hidden sm:table-cell" />
                <SortTh field="participations" label="Part." className="hidden sm:table-cell" />
                <SortTh field="avgPointsPerParticipation" label="Pts/T" className="px-1.5 sm:px-2.5" />
                <SortTh field="efficiency" label="%" className="px-1.5 sm:px-2.5" />
                <SortTh field="points" label="Pts Tot." className="hidden md:table-cell" />
                <SortTh field="avgGoalsForPerMatch" label="GP/J" className="hidden md:table-cell" />
                <SortTh
                  field="avgGoalsAgainstPerMatch"
                  label="GC/J"
                  className="hidden md:table-cell"
                />
                <SortTh field="avgPosition" label="Pos." className="pr-3 sm:px-2.5" />
                <SortTh field="titles" label="Tít." className="hidden lg:table-cell" />
                <SortTh field="g4Count" label="G4" className="hidden lg:table-cell" />
                <SortTh field="z4Count" label="Z4" className="hidden pr-4 lg:table-cell" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5] text-[12.5px] sm:text-[13px]">
              {sorted.map((st, idx) => {
                const fullName = STATE_NAMES[st.state] ?? st.state;
                return (
                  <tr
                    key={st.state}
                    onClick={() => setSelectedStateCode(st.state)}
                    className="group cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                  >
                    <td className="font-mono tabular-nums py-2.5 pl-3 pr-1 text-[11.5px] text-[#8A877F] sm:py-3 sm:pl-4 sm:text-[12px]">
                      {idx + 1}
                    </td>
                    <td className="px-1.5 py-2.5 sm:px-2.5 sm:py-3">
                      <div className="flex items-center gap-2 sm:gap-2.5">
                        <StateFlag state={st.state} size="sm" showCode={false} />
                        <div className="flex min-w-0 items-baseline gap-1.5">
                          <span className="max-w-[110px] truncate font-medium text-[#141413] transition-colors group-hover:text-[#146C43] sm:max-w-none">
                            {fullName}
                          </span>
                          <span className="font-mono hidden text-[10.5px] text-[#8A877F] sm:inline">
                            {st.state}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right text-[#66645E] sm:table-cell">
                      {st.clubsCount}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right text-[#66645E] sm:table-cell">
                      {st.participations}
                    </td>
                    <td className="font-mono tabular-nums px-1.5 py-2.5 text-right font-semibold text-[#141413] sm:px-2.5 sm:py-3">
                      {formatDecimal(st.avgPointsPerParticipation, 1)}
                    </td>
                    <td className="font-mono tabular-nums px-1.5 py-2.5 text-right font-medium text-[#146C43] sm:px-2.5 sm:py-3">
                      {formatDecimal(st.efficiency, 1)}%
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right text-[#66645E] md:table-cell">
                      {st.points.toLocaleString("pt-BR")}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right text-[#66645E] md:table-cell">
                      {formatDecimal(st.avgGoalsForPerMatch, 2)}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right text-[#66645E] md:table-cell">
                      {formatDecimal(st.avgGoalsAgainstPerMatch, 2)}
                    </td>
                    <td className="font-mono tabular-nums py-2.5 pl-1.5 pr-3 text-right text-[#141413] sm:px-2.5 sm:py-3">
                      {formatDecimal(st.avgPosition, 1)}º
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right lg:table-cell">
                      {st.titles > 0 ? (
                        <span className="font-semibold text-[#92400E]">{st.titles}</span>
                      ) : (
                        <span className="text-[#D4D0C5]">–</span>
                      )}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-3 text-right text-[#146C43] lg:table-cell">
                      {st.g4Count > 0 ? st.g4Count : <span className="text-[#D4D0C5]">–</span>}
                    </td>
                    <td className="font-mono tabular-nums hidden py-3 pl-2.5 pr-4 text-right text-[#B91C1C] lg:table-cell">
                      {st.z4Count > 0 ? st.z4Count : <span className="text-[#D4D0C5]">–</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* State Breakdown Modal: Who built these numbers */}
      <AnimatePresence>
        {selectedState && (
          <motion.div
            key="state-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedStateCode(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/50 p-2 backdrop-blur-[2px] sm:items-center sm:p-4"
          >
            <motion.div
              key="state-modal-panel"
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white shadow-2xl sm:max-h-[86vh]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-4 border-b border-[#E6E3DB] px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <StateFlag state={selectedState.state} size="md" showCode={false} />
                  <div>
                    <div className="flex items-baseline gap-2">
                      <h3 className="font-serif text-[24px] font-medium leading-none text-[#141413]">
                        {STATE_NAMES[selectedState.state] ?? selectedState.state}
                      </h3>
                      <span className="font-mono text-[12px] text-[#8A877F]">
                        {selectedState.state}
                      </span>
                    </div>
                    <p className="font-mono mt-1 text-[11px] text-[#66645E]">
                      {selectedState.clubsCount}{" "}
                      {selectedState.clubsCount === 1 ? "clube representante" : "clubes representantes"} ·{" "}
                      {selectedState.participations} participações ·{" "}
                      {selectedState.played.toLocaleString("pt-BR")} jogos
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedStateCode(null)}
                  aria-label="Fechar detalhes do estado"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] text-[#66645E] transition-colors hover:border-[#141413] hover:text-[#141413]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* State Summary KPI Strip */}
              <div className="grid grid-cols-2 divide-y divide-[#EFECE5] border-b border-[#E6E3DB] bg-[#F7F6F2] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
                <div className="px-4 py-3">
                  <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Média / Temp
                  </span>
                  <span className="font-serif tabular-nums text-[24px] font-medium text-[#141413]">
                    {formatDecimal(selectedState.avgPointsPerParticipation, 1)}
                  </span>
                  <span className="font-mono ml-1 text-[10.5px] text-[#8A877F]">pts</span>
                </div>
                <div className="px-4 py-3">
                  <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Aproveitamento
                  </span>
                  <span className="font-serif tabular-nums text-[24px] font-medium text-[#146C43]">
                    {formatDecimal(selectedState.efficiency, 1)}%
                  </span>
                </div>
                <div className="px-4 py-3">
                  <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Pontos Totais
                  </span>
                  <span className="font-serif tabular-nums text-[24px] font-medium text-[#141413]">
                    {selectedState.points.toLocaleString("pt-BR")}
                  </span>
                </div>
                <div className="px-4 py-3">
                  <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Posição Média
                  </span>
                  <span className="font-serif tabular-nums text-[24px] font-medium text-[#141413]">
                    {formatDecimal(selectedState.avgPosition, 1)}º
                  </span>
                </div>
                <div className="col-span-2 px-4 py-3 sm:col-span-1">
                  <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Tít. / G4 / Z4
                  </span>
                  <span className="font-mono tabular-nums mt-1 block text-[14px] font-semibold">
                    <span className="text-[#92400E]">{selectedState.titles}</span>
                    <span className="text-[#D4D0C5]"> / </span>
                    <span className="text-[#146C43]">{selectedState.g4Count}</span>
                    <span className="text-[#D4D0C5]"> / </span>
                    <span className="text-[#B91C1C]">{selectedState.z4Count}</span>
                  </span>
                </div>
              </div>

              {/* Contributing Clubs Table */}
              <div className="flex-1 overflow-y-auto">
                <div className="border-b border-[#EFECE5] px-5 py-2.5 sm:px-6">
                  <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-[#8A877F]">
                    Contribuição de cada clube de {selectedState.state}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#EFECE5] bg-[#FAF9F6] font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        <th className="py-2.5 pl-4 pr-2 sm:pl-5">Clube</th>
                        <th className="px-2 py-2.5 text-right">Part.</th>
                        <th className="px-2 py-2.5 text-right">Pts</th>
                        <th className="hidden px-2 py-2.5 sm:table-cell">Fatia dos pts</th>
                        <th className="hidden px-2 py-2.5 text-right sm:table-cell">Pts/T</th>
                        <th className="py-2.5 pl-2 pr-4 text-right sm:px-2">%</th>
                        <th className="hidden px-2 py-2.5 text-right md:table-cell">GP–GC</th>
                        <th className="hidden px-2 py-2.5 text-right sm:table-cell">Pos. Méd.</th>
                        <th className="hidden px-2 py-2.5 text-right sm:table-cell">Tít.</th>
                        <th className="hidden py-2.5 pl-2 pr-5 text-right md:table-cell">G4/Z4</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE5] text-[12.5px]">
                      {selectedState.clubs.map((c) => {
                        const t = TEAMS_BY_ID[c.teamId];
                        if (!t) return null;
                        return (
                          <tr
                            key={c.teamId}
                            className="group transition-colors hover:bg-[#FAF9F6]"
                          >
                            <td className="py-2.5 pl-4 pr-2 sm:pl-5">
                              <Link
                                href={`/times/${t.id}?divisao=${competitionId}`}
                                className="inline-flex max-w-[135px] items-center gap-2 font-medium text-[#141413] hover:text-[#146C43] sm:max-w-none"
                              >
                                <ClubBadge team={t} size="xs" />
                                <span className="truncate">{t.shortName}</span>
                                <ArrowUpRight className="hidden h-3 w-3 text-[#C7C3B8] opacity-0 transition-opacity group-hover:opacity-100 sm:inline" />
                              </Link>
                            </td>
                            <td className="font-mono tabular-nums px-2 py-2.5 text-right text-[#66645E]">
                              {c.participations}
                            </td>
                            <td className="font-mono tabular-nums px-2 py-2.5 text-right font-semibold text-[#141413]">
                              {c.points.toLocaleString("pt-BR")}
                            </td>
                            <td className="hidden px-2 py-2.5 sm:table-cell">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EFECE5]">
                                  <div
                                    className="h-full rounded-full bg-[#146C43]"
                                    style={{ width: `${Math.min(100, c.shareOfStatePoints)}%` }}
                                  />
                                </div>
                                <span className="font-mono tabular-nums text-[11px] text-[#66645E]">
                                  {formatDecimal(c.shareOfStatePoints, 1)}%
                                </span>
                              </div>
                            </td>
                            <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[#141413] sm:table-cell">
                              {formatDecimal(c.avgPointsPerSeason, 1)}
                            </td>
                            <td className="font-mono tabular-nums py-2.5 pl-2 pr-4 text-right text-[#146C43] sm:px-2">
                              {formatDecimal(c.efficiency, 1)}%
                            </td>
                            <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[#66645E] md:table-cell">
                              {c.goalsFor}–{c.goalsAgainst}
                            </td>
                            <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[#141413] sm:table-cell">
                              {formatDecimal(c.avgPosition, 1)}º
                            </td>
                            <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right sm:table-cell">
                              {c.titles > 0 ? (
                                <span className="font-semibold text-[#92400E]">{c.titles}</span>
                              ) : (
                                <span className="text-[#D4D0C5]">–</span>
                              )}
                            </td>
                            <td className="font-mono tabular-nums hidden py-2.5 pl-2 pr-5 text-right md:table-cell">
                              <span className="text-[#146C43]">{c.g4Count}</span>
                              <span className="text-[#D4D0C5]">/</span>
                              <span className="text-[#B91C1C]">{c.z4Count}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

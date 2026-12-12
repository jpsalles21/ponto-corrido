"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { TEAMS_BY_ID } from "@/lib/data-loader";
import type { StateRankingRow } from "@/lib/types";
import { cn, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { StateFlag } from "./StateFlag";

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

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [rows, sortKey, sortAsc]);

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
      {/* Top 3 States Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {top3.map((st, i) => {
            const topClub = TEAMS_BY_ID[st.topClubId];
            return (
              <div
                key={st.state}
                className="flex flex-col justify-between rounded-lg border border-[#E6E3DB] bg-white p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[12px] font-semibold text-[#8A877F]">
                      {i + 1}º
                    </span>
                    <StateFlag state={st.state} size="md" />
                  </div>
                  {st.titles > 0 && (
                    <span className="font-mono rounded-[4px] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                      {st.titles} {st.titles === 1 ? "título" : "títulos"}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <span className="font-serif tabular-nums text-[30px] font-medium leading-none text-[#141413]">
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

                <div className="mt-3 flex items-center justify-between border-t border-[#EFECE5] pt-2.5 text-[11.5px] text-[#66645E]">
                  <span className="font-mono">
                    {st.clubsCount} {st.clubsCount === 1 ? "clube" : "clubes"} · {st.participations}
                    ×
                  </span>
                  {topClub && (
                    <Link
                      href={`/times/${topClub.id}?divisao=${competitionId}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[#141413] hover:text-[#146C43]"
                    >
                      <ClubBadge team={topClub} size="xs" />
                      {topClub.shortName}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full States Table */}
      <div className="overflow-hidden rounded-lg border border-[#E6E3DB] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10.5px] font-medium tracking-[0.06em] text-[#66645E]">
                <th className="w-10 py-3 pl-4 pr-1 uppercase">#</th>
                <th className="px-2.5 py-3 uppercase">Estado</th>
                <SortTh field="clubsCount" label="Clubes" />
                <SortTh field="participations" label="Part." />
                <SortTh field="avgPointsPerParticipation" label="Pts/Temp" />
                <SortTh field="efficiency" label="%" />
                <SortTh field="points" label="Pts Tot." className="hidden sm:table-cell" />
                <SortTh field="avgGoalsForPerMatch" label="GP/J" className="hidden md:table-cell" />
                <SortTh
                  field="avgGoalsAgainstPerMatch"
                  label="GC/J"
                  className="hidden md:table-cell"
                />
                <SortTh field="avgPosition" label="Pos. Méd." />
                <SortTh field="titles" label="Tít." className="hidden lg:table-cell" />
                <SortTh field="g4Count" label="G4" className="hidden lg:table-cell" />
                <SortTh field="z4Count" label="Z4" className="hidden pr-4 lg:table-cell" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5] text-[13px]">
              {sorted.map((st, idx) => {
                const topClub = TEAMS_BY_ID[st.topClubId];
                return (
                  <tr key={st.state} className="transition-colors hover:bg-[#F7F6F2]">
                    <td className="font-mono tabular-nums py-2.5 pl-4 pr-1 text-[12px] text-[#8A877F]">
                      {idx + 1}
                    </td>
                    <td className="px-2.5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <StateFlag state={st.state} size="sm" />
                        {topClub && (
                          <Link
                            href={`/times/${topClub.id}?divisao=${competitionId}`}
                            className="hidden items-center gap-1.5 text-[12px] text-[#66645E] hover:text-[#146C43] xl:inline-flex"
                            title={`Maior pontuador de ${st.state}`}
                          >
                            <ClubBadge team={topClub} size="xs" />
                            <span>{topClub.shortName}</span>
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="font-mono tabular-nums px-2.5 py-2.5 text-right text-[#66645E]">
                      {st.clubsCount}
                    </td>
                    <td className="font-mono tabular-nums px-2.5 py-2.5 text-right text-[#66645E]">
                      {st.participations}
                    </td>
                    <td className="font-mono tabular-nums px-2.5 py-2.5 text-right font-semibold text-[#141413]">
                      {formatDecimal(st.avgPointsPerParticipation, 1)}
                    </td>
                    <td className="font-mono tabular-nums px-2.5 py-2.5 text-right text-[#146C43] font-medium">
                      {formatDecimal(st.efficiency, 1)}%
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-2.5 text-right text-[#66645E] sm:table-cell">
                      {st.points.toLocaleString("pt-BR")}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-2.5 text-right text-[#66645E] md:table-cell">
                      {formatDecimal(st.avgGoalsForPerMatch, 2)}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-2.5 text-right text-[#66645E] md:table-cell">
                      {formatDecimal(st.avgGoalsAgainstPerMatch, 2)}
                    </td>
                    <td className="font-mono tabular-nums px-2.5 py-2.5 text-right text-[#141413]">
                      {formatDecimal(st.avgPosition, 1)}º
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-2.5 text-right lg:table-cell">
                      {st.titles > 0 ? (
                        <span className="font-semibold text-[#92400E]">{st.titles}</span>
                      ) : (
                        <span className="text-[#D4D0C5]">–</span>
                      )}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2.5 py-2.5 text-right text-[#146C43] lg:table-cell">
                      {st.g4Count > 0 ? st.g4Count : <span className="text-[#D4D0C5]">–</span>}
                    </td>
                    <td className="font-mono tabular-nums hidden py-2.5 pl-2.5 pr-4 text-right text-[#B91C1C] lg:table-cell">
                      {st.z4Count > 0 ? st.z4Count : <span className="text-[#D4D0C5]">–</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

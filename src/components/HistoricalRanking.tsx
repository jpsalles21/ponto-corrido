"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import {
  getAvailableYears,
  getCompetitions,
  getSeasons,
  TEAMS_BY_ID,
} from "@/lib/data-loader";
import { computeAllTimeRanking, computeStateRankings } from "@/lib/standings";
import type { AllTimeRankingRow } from "@/lib/types";
import { cn, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";
import { StateRankingTable } from "./StateRankingTable";

type SortField =
  | "points"
  | "seasonsPlayed"
  | "avgPointsPerSeason"
  | "goalsFor"
  | "avgGoalsForPerMatch"
  | "goalDiff"
  | "efficiency"
  | "avgPosition"
  | "titles"
  | "g4Count"
  | "z4Count";

const MIN_SEASONS_OPTIONS = [
  { value: 1, label: "Mín. 1 temporada" },
  { value: 5, label: "Mín. 5 temporadas" },
  { value: 10, label: "Mín. 10 temporadas" },
  { value: 15, label: "Mín. 15 temporadas" },
];

const VENUE_OPTIONS: SegmentedOption<"all" | "home" | "away">[] = [
  { value: "all", label: "Geral" },
  { value: "home", label: "Mandante" },
  { value: "away", label: "Visitante" },
];

export function HistoricalRanking() {
  const competitions = useMemo(() => getCompetitions(), []);
  const [competitionId, setCompetitionId] = useState<string>("serie-a");

  const allSeasons = useMemo(() => getSeasons(competitionId), [competitionId]);
  const allYears = useMemo(() => getAvailableYears(competitionId), [competitionId]);
  const minYear = allYears[0] ?? 2006;
  const maxYear = allYears[allYears.length - 1] ?? 2026;

  const [viewMode, setViewMode] = useState<"clubs" | "states">("clubs");
  const [venue, setVenue] = useState<"all" | "home" | "away">("all");
  const [fromYear, setFromYear] = useState<number>(minYear);
  const [toYear, setToYear] = useState<number>(maxYear);
  const [minSeasons, setMinSeasons] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortField, setSortField] = useState<SortField>("points");
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const divisionOptions: SegmentedOption<string>[] = useMemo(
    () => competitions.map((c) => ({ value: c.id, label: c.shortName })),
    [competitions]
  );

  const yearOptions = useMemo(
    () => allYears.map((y) => ({ value: y, label: String(y) })),
    [allYears]
  );

  const ranking = useMemo(() => {
    const raw = computeAllTimeRanking(allSeasons, { fromYear, toYear, venue });
    const q = searchQuery.trim().toLowerCase();
    const filtered = raw.filter((r) => {
      if (r.seasonsPlayed < minSeasons) return false;
      if (q) {
        const team = TEAMS_BY_ID[r.teamId];
        if (!team) return false;
        const hit =
          team.name.toLowerCase().includes(q) ||
          team.shortName.toLowerCase().includes(q) ||
          team.code.toLowerCase().includes(q) ||
          team.state.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      const diff = a[sortField] - b[sortField];
      return sortAsc ? diff : -diff;
    });
  }, [allSeasons, fromYear, toYear, venue, minSeasons, searchQuery, sortField, sortAsc]);

  const stateRanking = useMemo(
    () => computeStateRankings(allSeasons, { fromYear, toYear, venue }),
    [allSeasons, fromYear, toYear, venue]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === "avgPosition");
    }
  };

  const SortHeader = ({
    field,
    label,
    className,
  }: {
    field: SortField;
    label: string;
    className?: string;
  }) => {
    const active = sortField === field;
    return (
      <th className={cn("px-2 py-2.5 text-right", className)}>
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
            (sortAsc ? (
              <ArrowUp className="h-3 w-3" />
            ) : (
              <ArrowDown className="h-3 w-3" />
            ))}
        </button>
      </th>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Editorial Hero Card */}
      <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        <div
          className="h-[3px] w-full"
          style={{
            backgroundColor: competitionId === "serie-a" ? "#146C43" : "#2A9D8F",
          }}
        />
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
                Classificação Consolidada · {competitionId === "serie-a" ? "Série A" : "Série B"}
              </p>
              <h1 className="font-serif mt-1 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[40px]">
                Ranking Histórico{" "}
                <span className="tabular-nums italic">
                  {fromYear}–{toYear}
                </span>
              </h1>
              <p className="mt-1.5 text-[13px] text-[#66645E]">
                Médias calculadas apenas sobre as temporadas disputadas por cada clube.
              </p>
            </div>

            <SegmentedControl
              options={divisionOptions}
              value={competitionId}
              onChange={setCompetitionId}
              layoutId="hist-division-pill"
              size="md"
            />
          </div>

          <div className="mt-5 flex items-center gap-6 border-t border-[#EFECE5] pt-1">
            {[
              { id: "clubs" as const, label: `Por Clube (${ranking.length})` },
              { id: "states" as const, label: `Por Estado (${stateRanking.length})` },
            ].map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={cn(
                    "relative cursor-pointer py-3 text-[13.5px] font-medium transition-colors",
                    active ? "text-[#141413]" : "text-[#66645E] hover:text-[#141413]"
                  )}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <motion.span
                      layoutId="hist-view-underline"
                      transition={{ type: "spring", stiffness: 480, damping: 38 }}
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141413]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Unified Contextual Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#E6E3DB] bg-white px-3 py-2.5 sm:gap-3 sm:px-4">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar clube no ranking..."
              className="h-8 w-full rounded-md border border-[#E6E3DB] bg-[#FAF9F6] pl-8 pr-7 text-[12.5px] text-[#141413] placeholder:text-[#9A978F] outline-none transition-colors focus:border-[#141413] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[#8A877F] hover:text-[#141413]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <CustomSelect
              options={yearOptions}
              value={fromYear}
              onChange={(v) => {
                setFromYear(v);
                if (v > toYear) setToYear(v);
              }}
              ariaLabel="Ano inicial"
              compact
              triggerClassName="font-mono tabular-nums font-semibold"
              menuClassName="min-w-[92px]"
            />
            <span className="text-[#8A877F]">–</span>
            <CustomSelect
              options={yearOptions}
              value={toYear}
              onChange={(v) => {
                setToYear(v);
                if (v < fromYear) setFromYear(v);
              }}
              ariaLabel="Ano final"
              align="right"
              compact
              triggerClassName="font-mono tabular-nums font-semibold"
              menuClassName="min-w-[92px]"
            />
          </div>

          <CustomSelect
            options={MIN_SEASONS_OPTIONS}
            value={minSeasons}
            onChange={setMinSeasons}
            ariaLabel="Mínimo de temporadas"
            align="right"
            compact
          />

          <SegmentedControl
            options={VENUE_OPTIONS}
            value={venue}
            onChange={setVenue}
            layoutId="hist-venue-pill"
          />
        </div>

        <span className="font-mono text-[11px] text-[#8A877F]">
          {ranking.length} {ranking.length === 1 ? "clube" : "clubes"} · clique nas colunas para
          ordenar
        </span>
      </div>

      {viewMode === "states" ? (
        <StateRankingTable rows={stateRanking} competitionId={competitionId} />
      ) : (
      <section className="overflow-hidden rounded-lg border border-[#E6E3DB] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium tracking-[0.05em] text-[#66645E] sm:text-[10.5px] sm:tracking-[0.06em]">
                <th className="w-8 py-2.5 pl-3 pr-1 uppercase sm:w-11 sm:py-3 sm:pl-5 sm:pr-2">#</th>
                <th className="px-1.5 py-2.5 uppercase sm:px-2.5 sm:py-3">Clube</th>
                <SortHeader field="seasonsPlayed" label="T" className="sm:hidden" />
                <SortHeader field="seasonsPlayed" label="Temp." className="hidden sm:table-cell" />
                <SortHeader field="points" label="Pts" />
                <SortHeader field="avgPointsPerSeason" label="Pts/T" className="hidden sm:table-cell" />
                <SortHeader field="efficiency" label="%" className="pr-3 sm:pr-2" />
                <SortHeader field="goalsFor" label="GP" className="hidden md:table-cell" />
                <SortHeader
                  field="avgGoalsForPerMatch"
                  label="GP/J"
                  className="hidden md:table-cell"
                />
                <SortHeader field="goalDiff" label="SG" className="hidden md:table-cell" />
                <SortHeader field="avgPosition" label="Pos. Méd." className="hidden sm:table-cell" />
                <SortHeader field="titles" label="Tít." className="hidden lg:table-cell" />
                <SortHeader field="g4Count" label="G4" className="hidden lg:table-cell" />
                <SortHeader field="z4Count" label="Z4" className="hidden pr-4 lg:table-cell" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5] text-[12.5px] sm:text-[13.5px]">
              {ranking.map((row: AllTimeRankingRow, idx: number) => {
                const team = TEAMS_BY_ID[row.teamId];
                if (!team) return null;

                return (
                  <tr key={row.teamId} className="group transition-colors hover:bg-[#F7F6F2]">
                    <td className="font-mono tabular-nums py-2.5 pl-3 pr-1 text-[11.5px] text-[#8A877F] sm:py-3 sm:pl-5 sm:pr-2 sm:text-[12px]">
                      {idx + 1}
                    </td>
                    <td className="px-1.5 py-2.5 sm:px-2.5 sm:py-3">
                      <Link
                        href={`/times/${row.teamId}?divisao=${competitionId}`}
                        className="inline-flex max-w-[145px] items-center gap-2 font-medium text-[#141413] transition-colors group-hover:text-[#146C43] sm:max-w-none sm:gap-2.5"
                      >
                        <ClubBadge team={team} size="xs" className="sm:hidden" />
                        <ClubBadge team={team} size="sm" className="hidden sm:inline-flex" />
                        <span className="truncate">{team.shortName}</span>
                      </Link>
                    </td>
                    <td className="font-mono tabular-nums px-1.5 py-2.5 text-right text-[12px] text-[#66645E] sm:px-2 sm:text-[12.5px]">
                      {row.seasonsPlayed}
                    </td>
                    <td className="font-mono tabular-nums px-1.5 py-2.5 text-right font-semibold text-[#141413] sm:px-2">
                      {row.points}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#141413] sm:table-cell">
                      {formatDecimal(row.avgPointsPerSeason, 1)}
                    </td>
                    <td className="font-mono tabular-nums py-2.5 pl-1.5 pr-3 text-right text-[12px] text-[#66645E] sm:px-2 sm:text-[12.5px]">
                      {formatDecimal(row.efficiency, 1)}%
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#66645E] md:table-cell">
                      {row.goalsFor}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#66645E] md:table-cell">
                      {formatDecimal(row.avgGoalsForPerMatch, 2)}
                    </td>
                    <td
                      className={cn(
                        "font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] font-medium md:table-cell",
                        row.goalDiff > 0
                          ? "text-[#146C43]"
                          : row.goalDiff < 0
                          ? "text-[#B91C1C]"
                          : "text-[#66645E]"
                      )}
                    >
                      {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#141413] sm:table-cell">
                      {formatDecimal(row.avgPosition, 1)}º
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] lg:table-cell">
                      {row.titles > 0 ? (
                        <span className="font-semibold text-[#92400E]">{row.titles}</span>
                      ) : (
                        <span className="text-[#D4D0C5]">–</span>
                      )}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#146C43] lg:table-cell">
                      {row.g4Count > 0 ? row.g4Count : <span className="text-[#D4D0C5]">–</span>}
                    </td>
                    <td className="font-mono tabular-nums hidden py-2.5 pl-2 pr-4 text-right text-[12.5px] text-[#B91C1C] lg:table-cell">
                      {row.z4Count > 0 ? row.z4Count : <span className="text-[#D4D0C5]">–</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </motion.div>
  );
}

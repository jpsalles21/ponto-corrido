"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LayoutGroup, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import {
  getAvailableYears,
  getCompetition,
  getCompetitions,
  getSeason,
  TEAMS_BY_ID,
} from "@/lib/data-loader";
import { computeStandings } from "@/lib/standings";
import type { FormResult, TableFilterMode, ZoneType } from "@/lib/types";
import { cn, formatDateBR, formatDecimal } from "@/lib/utils";
import { ClinchBadge } from "./ClinchBadge";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";
import { RoundSelector } from "./RoundSelector";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";

const MODE_OPTIONS: SegmentedOption<TableFilterMode>[] = [
  { value: "cumulative", label: "Acumulada" },
  { value: "first_half", label: "1º Turno" },
  { value: "second_half", label: "2º Turno" },
  { value: "home", label: "Mandante" },
  { value: "away", label: "Visitante" },
];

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

const FORM_DOT: Record<FormResult, string> = {
  W: "bg-[#146C43]",
  D: "bg-[#C7C3B8]",
  L: "bg-[#B91C1C]",
};

function modeSubtitle(
  mode: TableFilterMode,
  round: number,
  totalRounds: number,
  roundLabel?: string
): string {
  switch (mode) {
    case "cumulative":
      if (roundLabel) {
        return `Classificação final da fase regular · exibindo jogos de ${roundLabel}`;
      }
      return round === totalRounds
        ? `Classificação final após todas as ${totalRounds} rodadas`
        : `Acumulada da 1ª até a ${round}ª rodada`;
    case "first_half":
      return `Recorte do 1º turno (rodadas 1 a ${Math.min(round, 19)})`;
    case "second_half":
      return round < 20
        ? "O 2º turno começa na 20ª rodada"
        : `Recorte do 2º turno (rodadas 20 a ${round})`;
    case "home":
      return `Apenas mandante até a ${round}ª rodada`;
    case "away":
      return `Apenas visitante até a ${round}ª rodada`;
  }
}

export function StandingsExplorer() {
  const searchParams = useSearchParams();
  const competitions = useMemo(() => getCompetitions(), []);

  const initialComp = useMemo(() => {
    const param = searchParams.get("divisao");
    return competitions.some((c) => c.id === param) ? param! : "serie-a";
  }, [searchParams, competitions]);

  const [competitionId, setCompetitionId] = useState<string>(initialComp);
  const years = useMemo(() => getAvailableYears(competitionId), [competitionId]);
  const latestYear = years[years.length - 1] ?? 2026;

  const initialYear = useMemo(() => {
    const param = Number(searchParams.get("ano"));
    return years.includes(param) ? param : latestYear;
  }, [searchParams, years, latestYear]);

  const initialRound = useMemo(() => {
    const param = Number(searchParams.get("rodada"));
    const s = getSeason(initialYear, initialComp);
    const maxR = s?.totalRounds ?? 38;
    return param >= 1 && param <= maxR ? param : maxR;
  }, [searchParams, initialYear, initialComp]);

  const [year, setYear] = useState<number>(initialYear);
  const [round, setRound] = useState<number>(initialRound);
  const [mode, setMode] = useState<TableFilterMode>("cumulative");
  const [isPlaying, setIsPlaying] = useState(false);
  const [spotlight, setSpotlight] = useState("");

  const competition = useMemo(() => getCompetition(competitionId), [competitionId]);
  const season = useMemo(() => getSeason(year, competitionId), [year, competitionId]);
  const totalRounds = season?.totalRounds ?? 38;

  useEffect(() => {
    setCompetitionId(initialComp);
  }, [initialComp]);

  useEffect(() => {
    setYear(initialYear);
  }, [initialYear]);

  useEffect(() => {
    setRound(initialRound);
  }, [initialRound]);

  // Keep round within bounds when switching between 38-round and 40-round (playoff) seasons
  useEffect(() => {
    setRound((prev) => {
      if (prev > totalRounds) return totalRounds;
      if (prev === 38 && totalRounds === 40) return 40;
      return prev;
    });
  }, [totalRounds]);

  useEffect(() => {
    if (!isPlaying) return;
    if (round >= totalRounds) {
      setIsPlaying(false);
      return;
    }
    const timer = setInterval(() => {
      setRound((prev) => {
        if (prev >= totalRounds) {
          setIsPlaying(false);
          return totalRounds;
        }
        return prev + 1;
      });
    }, 650);
    return () => clearInterval(timer);
  }, [isPlaying, round, totalRounds]);

  const standings = useMemo(() => {
    if (!season) return [];
    return computeStandings(season, round, mode);
  }, [season, round, mode]);

  // Dynamic G-X cutoff in Serie A cumulative table
  const dynamicLibCutoff = useMemo(() => {
    if (competitionId !== "serie-a" || mode !== "cumulative") return null;
    const viaLeagueLib = standings.filter(
      (r) =>
        r.qualifiedViaLeague === "libertadores" ||
        r.qualifiedViaLeague === "pre-libertadores"
    );
    if (viaLeagueLib.length === 0) return null;
    return Math.max(...viaLeagueLib.map((r) => r.position));
  }, [competitionId, mode, standings]);

  const currentRoundObj = useMemo(() => {
    if (!season) return undefined;
    return season.rounds.find((r) => r.round === round);
  }, [season, round]);

  const roundMatches = useMemo(() => currentRoundObj?.matches ?? [], [currentRoundObj]);

  // Sort fixtures chronologically without splitting into date groups
  const sortedMatches = useMemo(() => {
    return [...roundMatches].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  }, [roundMatches]);

  const divisionOptions: SegmentedOption<string>[] = useMemo(
    () => competitions.map((c) => ({ value: c.id, label: c.shortName })),
    [competitions]
  );

  const yearOptions = useMemo(
    () => [...years].reverse().map((y) => ({ value: y, label: String(y) })),
    [years]
  );

  const yearIndex = years.indexOf(year);
  const normalizedSpotlight = spotlight.trim().toLowerCase();

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (round >= totalRounds) setRound(1);
      setIsPlaying(true);
    }
  };

  if (!season) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Editorial Masthead Card */}
      <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        <div
          className="h-[3px] w-full"
          style={{
            backgroundColor: competitionId === "serie-a" ? "#146C43" : "#2A9D8F",
          }}
        />
        <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 sm:gap-4">
              {competition?.logo && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={competition.logo}
                  alt={competition.name}
                  className="h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12"
                />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#66645E] sm:text-[11px]">
                    {competition?.name ?? "Campeonato Brasileiro"}
                  </p>
                  <Link
                    href={`/campeonatos/${competitionId}/${year}`}
                    className="font-mono inline-flex items-center gap-0.5 text-[10.5px] font-medium text-[#146C43] hover:underline sm:text-[11px]"
                  >
                    Raio-X {year}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
                <h1 className="font-serif mt-0.5 text-[28px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[40px]">
                  Temporada <span className="tabular-nums italic">{year}</span>
                </h1>
              </div>
            </div>

            {/* Division + Year Controls */}
            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <SegmentedControl
                options={divisionOptions}
                value={competitionId}
                onChange={(val) => {
                  setIsPlaying(false);
                  setCompetitionId(val);
                }}
                layoutId="standings-division-pill"
                size="md"
              />

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={yearIndex <= 0}
                  onClick={() => {
                    setIsPlaying(false);
                    if (yearIndex > 0) setYear(years[yearIndex - 1]);
                  }}
                  aria-label="Temporada anterior"
                  className="flex h-9 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-white text-[#141413] transition-colors hover:border-[#141413] disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <CustomSelect
                  options={yearOptions}
                  value={year}
                  onChange={(y) => {
                    setIsPlaying(false);
                    setYear(y);
                  }}
                  ariaLabel="Selecionar temporada"
                  align="right"
                  triggerClassName="font-mono tabular-nums min-w-[88px] font-semibold"
                  menuClassName="min-w-[116px]"
                />

                <button
                  type="button"
                  disabled={yearIndex >= years.length - 1}
                  onClick={() => {
                    setIsPlaying(false);
                    if (yearIndex < years.length - 1) setYear(years[yearIndex + 1]);
                  }}
                  aria-label="Próxima temporada"
                  className="flex h-9 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-white text-[#141413] transition-colors hover:border-[#141413] disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-[#EFECE5] pt-4">
            <RoundSelector
              round={round}
              totalRounds={season.totalRounds}
              onChange={(r) => {
                setIsPlaying(false);
                setRound(r);
              }}
              showPlay
              isPlaying={isPlaying}
              onTogglePlay={handleTogglePlay}
              subtitle={modeSubtitle(mode, round, season.totalRounds, currentRoundObj?.label)}
              rightSlot={
                <SegmentedControl
                  options={MODE_OPTIONS}
                  value={mode}
                  onChange={(val) => {
                    setMode(val);
                    if (val === "second_half" && round < 20) {
                      setRound(season.totalRounds);
                    }
                  }}
                  layoutId="standings-mode-pill"
                />
              }
            />

            <div className="flex items-center sm:justify-end">
              <div className="relative flex w-full items-center sm:w-52">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8A877F]" />
                <input
                  type="text"
                  value={spotlight}
                  onChange={(e) => setSpotlight(e.target.value)}
                  placeholder="Destacar clube na tabela..."
                  className="h-8 w-full rounded-md border border-[#E6E3DB] bg-[#FAF9F6] pl-8 pr-6 text-[12px] text-[#141413] placeholder:text-[#9A978F] outline-none transition-colors focus:border-[#141413] focus:bg-white sm:h-7.5"
                />
                {spotlight && (
                  <button
                    type="button"
                    onClick={() => setSpotlight("")}
                    aria-label="Limpar busca"
                    className="absolute right-2 cursor-pointer text-[#8A877F] hover:text-[#141413]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Standings Table (Left) + Upgraded Fixtures Panel (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Standings Table */}
        <section className="lg:col-span-8">
          <div className="overflow-x-auto rounded-lg border border-[#E6E3DB] bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#66645E] sm:text-[10.5px] sm:tracking-[0.06em]">
                  <th className="w-8 py-2.5 pl-3 pr-1 sm:w-11 sm:pl-4">#</th>
                  <th className="hidden w-8 px-1 py-2.5 text-center sm:table-cell">Δ</th>
                  <th className="px-1.5 py-2.5 sm:px-2">Clube</th>
                  <th className="px-1.5 py-2.5 text-right font-semibold text-[#141413] sm:px-2">Pts</th>
                  <th className="px-1.5 py-2.5 text-right sm:px-2">J</th>
                  <th className="px-1.5 py-2.5 text-right sm:px-2">V</th>
                  <th className="hidden px-2 py-2.5 text-right sm:table-cell">E</th>
                  <th className="hidden px-2 py-2.5 text-right sm:table-cell">D</th>
                  <th className="hidden px-2 py-2.5 text-right md:table-cell">GP</th>
                  <th className="hidden px-2 py-2.5 text-right md:table-cell">GC</th>
                  <th className="py-2.5 pl-1.5 pr-3 text-right sm:px-2">SG</th>
                  <th className="hidden px-2 py-2.5 text-right md:table-cell">%</th>
                  <th className="hidden py-2.5 pl-2 pr-4 text-right xl:table-cell">Forma</th>
                </tr>
              </thead>
              <LayoutGroup id={`standings-${competitionId}-${year}`}>
                <tbody className="divide-y divide-[#EFECE5] text-[12.5px] sm:text-[13.5px]">
                  {standings.map((row) => {
                    const team = TEAMS_BY_ID[row.teamId];
                    if (!team) return null;
                    const isHighlighted =
                      normalizedSpotlight.length > 0 &&
                      (team.name.toLowerCase().includes(normalizedSpotlight) ||
                        team.shortName.toLowerCase().includes(normalizedSpotlight) ||
                        team.code.toLowerCase().includes(normalizedSpotlight));
                    const isDimmed = normalizedSpotlight.length > 0 && !isHighlighted;

                    return (
                      <motion.tr
                        key={row.teamId}
                        layout="position"
                        transition={{
                          layout: { type: "spring", stiffness: 360, damping: 34, mass: 0.9 },
                        }}
                        className={cn(
                          "group bg-white transition-colors duration-150 hover:bg-[#F7F6F2]",
                          isHighlighted && "bg-[#146C43]/[0.07] hover:bg-[#146C43]/[0.1]",
                          isDimmed && "opacity-35"
                        )}
                      >
                      <td className="relative py-2.5 pl-3 pr-1 sm:pl-4">
                        <span
                          className={cn(
                            "absolute bottom-0 left-0 top-0 w-[3px]",
                            ZONE_BAR[row.zone]
                          )}
                        />
                        <span className="font-mono tabular-nums text-[12px] font-medium text-[#66645E] sm:text-[12.5px]">
                          {row.position}
                        </span>
                      </td>

                      <td className="font-mono tabular-nums hidden px-1 py-2.5 text-center text-[11px] sm:table-cell">
                        {row.positionDelta > 0 ? (
                          <span className="text-[#146C43]">+{row.positionDelta}</span>
                        ) : row.positionDelta < 0 ? (
                          <span className="text-[#B91C1C]">{row.positionDelta}</span>
                        ) : (
                          <span className="text-[#D4D0C5]">–</span>
                        )}
                      </td>

                      <td className="px-1.5 py-2.5 sm:px-2">
                        <Link
                          href={`/times/${row.teamId}?divisao=${competitionId}`}
                          className="inline-flex max-w-[148px] items-center gap-2 font-medium text-[#141413] transition-colors group-hover:text-[#146C43] sm:max-w-none sm:gap-2.5"
                        >
                          <ClubBadge team={team} size="xs" className="sm:hidden" />
                          <ClubBadge team={team} size="sm" className="hidden sm:inline-flex" />
                          <span className="truncate">{team.shortName}</span>
                          {row.clinch && (
                            <span className="hidden sm:inline-flex">
                              <ClinchBadge clinch={row.clinch} />
                            </span>
                          )}
                          {row.pointAdjustment !== 0 && (
                            <span
                              title={row.adjustmentReason}
                              className="font-mono rounded-[3px] bg-[#FEE2E2] px-1 py-0.5 text-[9.5px] font-medium text-[#991B1B] sm:px-1.5 sm:text-[10px]"
                            >
                              {row.pointAdjustment}
                            </span>
                          )}
                        </Link>
                      </td>

                      <td className="font-mono tabular-nums px-1.5 py-2.5 text-right text-[13px] font-semibold text-[#141413] sm:px-2 sm:text-[13.5px]">
                        {row.points}
                      </td>
                      <td className="font-mono tabular-nums px-1.5 py-2.5 text-right text-[12px] text-[#66645E] sm:px-2 sm:text-[12.5px]">
                        {row.played}
                      </td>
                      <td className="font-mono tabular-nums px-1.5 py-2.5 text-right text-[12px] text-[#66645E] sm:px-2 sm:text-[12.5px]">
                        {row.wins}
                      </td>
                      <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#66645E] sm:table-cell">
                        {row.draws}
                      </td>
                      <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#66645E] sm:table-cell">
                        {row.losses}
                      </td>
                      <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#66645E] md:table-cell">
                        {row.goalsFor}
                      </td>
                      <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12.5px] text-[#66645E] md:table-cell">
                        {row.goalsAgainst}
                      </td>
                      <td
                        className={cn(
                          "font-mono tabular-nums py-2.5 pl-1.5 pr-3 text-right text-[12px] font-medium sm:px-2 sm:text-[12.5px]",
                          row.goalDiff > 0
                            ? "text-[#146C43]"
                            : row.goalDiff < 0
                            ? "text-[#B91C1C]"
                            : "text-[#66645E]"
                        )}
                      >
                        {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                      </td>
                      <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12px] text-[#66645E] md:table-cell">
                        {formatDecimal(row.efficiency, 0)}%
                      </td>
                      <td className="hidden py-2.5 pl-2 pr-4 text-right xl:table-cell">
                        <div className="inline-flex items-center gap-1">
                          {row.form.map((res, idx) => (
                            <span
                              key={idx}
                              title={res === "W" ? "Vitória" : res === "D" ? "Empate" : "Derrota"}
                              className={cn("h-1.5 w-1.5 rounded-full", FORM_DOT[res])}
                            />
                          ))}
                        </div>
                      </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </LayoutGroup>
            </table>
          </div>

          {/* Dynamic Legend (Série A vs Série B) */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-[#66645E]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {season.zones.promotion && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-[3px] bg-[#146C43]" />
                  {season.zones.playoffs
                    ? "Acesso direto (G2)"
                    : "Acesso à Série A (G4)"}
                </span>
              )}
              {season.zones.playoffs && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-[3px] bg-[#2A9D8F]" />
                  Playoffs de acesso (G6)
                </span>
              )}
              {season.zones.libertadores && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-[3px] bg-[#146C43]" />
                  Libertadores{dynamicLibCutoff ? ` (G${dynamicLibCutoff})` : ""}
                </span>
              )}
              {season.zones.preLibertadores && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-[3px] bg-[#2A9D8F]" />
                  Pré-Libertadores
                </span>
              )}
              {season.zones.sulAmericana && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-[3px] bg-[#2B6CB0]" />
                  Sul-Americana
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-[3px] bg-[#B91C1C]" />
                {competitionId === "serie-b" ? "Rebaixamento à Série C (Z4)" : "Rebaixamento (Z4)"}
              </span>
            </div>

            {season.pointAdjustments.length > 0 && round >= 38 && mode === "cumulative" && (
              <span className="font-mono text-[11px] text-[#8A877F]">
                * Inclui punições oficiais do STJD
              </span>
            )}
          </div>
        </section>

        {/* Right Column: Classic Symmetric Matchday Scoreboard (sorted by date, single list) */}
        <aside className="lg:col-span-4">
          <div className="flex items-baseline justify-between border-b border-[#141413]/15 pb-2.5">
            <h2 className="font-serif text-[21px] font-medium tracking-[-0.015em] text-[#141413]">
              {currentRoundObj?.label ?? `Jogos da ${round}ª rodada`}
            </h2>
            <span className="font-mono text-[11px] text-[#8A877F]">
              {sortedMatches.length} partidas
            </span>
          </div>

          <div className="mt-3 overflow-hidden rounded-lg border border-[#E6E3DB] bg-white divide-y divide-[#EFECE5]">
            {sortedMatches.map((m, idx) => {
              const home = TEAMS_BY_ID[m.home];
              const away = TEAMS_BY_ID[m.away];
              if (!home || !away) return null;

              const matchHighlighted =
                normalizedSpotlight.length > 0 &&
                (home.name.toLowerCase().includes(normalizedSpotlight) ||
                  away.name.toLowerCase().includes(normalizedSpotlight) ||
                  home.shortName.toLowerCase().includes(normalizedSpotlight) ||
                  away.shortName.toLowerCase().includes(normalizedSpotlight) ||
                  home.code.toLowerCase().includes(normalizedSpotlight) ||
                  away.code.toLowerCase().includes(normalizedSpotlight));

              return (
                <div
                  key={`${m.home}-${m.away}-${idx}`}
                  className={cn(
                    "px-4 py-3 transition-colors hover:bg-[#FAF9F6]",
                    matchHighlighted && "bg-[#146C43]/[0.07]"
                  )}
                >
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    {/* Home: CODE + Crest */}
                    <Link
                      href={`/times/${home.id}?divisao=${competitionId}`}
                      title={home.name}
                      className="group flex items-center justify-end gap-2.5"
                    >
                      <span className="font-mono text-[14px] font-semibold tracking-[0.04em] text-[#141413] transition-colors group-hover:text-[#146C43]">
                        {home.code}
                      </span>
                      <ClubBadge team={home} size="sm" />
                    </Link>

                    {/* Center Score: 4 × 0 */}
                    <div className="font-mono tabular-nums flex min-w-[68px] items-center justify-center gap-2">
                      {m.doubleWO ? (
                        <span className="text-[12px] font-semibold text-[#8A877F]">W.O.</span>
                      ) : (
                        <>
                          <span className="text-[18px] font-bold leading-none text-[#141413]">
                            {m.homeGoals}
                          </span>
                          <span className="text-[12px] font-normal text-[#B0ACA2]">×</span>
                          <span className="text-[18px] font-bold leading-none text-[#141413]">
                            {m.awayGoals}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Away: Crest + CODE */}
                    <Link
                      href={`/times/${away.id}?divisao=${competitionId}`}
                      title={away.name}
                      className="group flex items-center justify-start gap-2.5"
                    >
                      <ClubBadge team={away} size="sm" />
                      <span className="font-mono text-[14px] font-semibold tracking-[0.04em] text-[#141413] transition-colors group-hover:text-[#146C43]">
                        {away.code}
                      </span>
                    </Link>
                  </div>

                  <div className="font-mono mt-1.5 text-center text-[10px] text-[#9A978F]">
                    {m.doubleWO ? m.note : formatDateBR(m.date)}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

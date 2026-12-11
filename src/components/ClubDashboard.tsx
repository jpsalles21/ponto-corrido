"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Table2 } from "lucide-react";
import {
  getAvailableYears,
  getCompetitions,
  getSeasons,
  TEAMS,
  TEAMS_BY_ID,
} from "@/lib/data-loader";
import { computeClubAnalytics, computeHeadToHead } from "@/lib/standings";
import type { Team } from "@/lib/types";
import { cn, formatDateBR, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { ClubRoundChart } from "./ClubRoundChart";
import { ClubTrajectoryChart } from "./ClubTrajectoryChart";
import { CustomSelect } from "./CustomSelect";
import { RoundSelector } from "./RoundSelector";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";
import { StandingsModal } from "./StandingsModal";
import { TrophyCabinet } from "./TrophyCabinet";

const VENUE_OPTIONS: SegmentedOption<"all" | "home" | "away">[] = [
  { value: "all", label: "Todos" },
  { value: "home", label: "Mandante" },
  { value: "away", label: "Visitante" },
];

const HALF_OPTIONS: SegmentedOption<"all" | "first" | "second">[] = [
  { value: "all", label: "Campeonato todo" },
  { value: "first", label: "1º Turno" },
  { value: "second", label: "2º Turno" },
];

const ROUND_LIST_SORT: SegmentedOption<"position" | "year">[] = [
  { value: "position", label: "Por posição" },
  { value: "year", label: "Por ano" },
];

const TRAJECTORY_PALETTE = ["#141413", "#146C43", "#B47B00", "#B91C1C"];

interface ClubDashboardProps {
  team: Team;
}

export function ClubDashboard({ team }: ClubDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const competitions = useMemo(() => getCompetitions(), []);

  // Determine default division: query param -> serie-a if participated -> serie-b
  const defaultDivision = useMemo(() => {
    const param = searchParams.get("divisao");
    if (param === "serie-a" || param === "serie-b") return param;
    const playedA = getSeasons("serie-a").some((s) => s.teams.includes(team.id));
    return playedA ? "serie-a" : "serie-b";
  }, [searchParams, team.id]);

  const [competitionId, setCompetitionId] = useState<string>(defaultDivision);

  const allSeasons = useMemo(() => getSeasons(competitionId), [competitionId]);
  const allYears = useMemo(() => getAvailableYears(competitionId), [competitionId]);
  const minYear = allYears[0] ?? 2006;
  const maxYear = allYears[allYears.length - 1] ?? 2026;

  const [fromYear, setFromYear] = useState<number>(minYear);
  const [toYear, setToYear] = useState<number>(maxYear);
  const [venue, setVenue] = useState<"all" | "home" | "away">("all");
  const [half, setHalf] = useState<"all" | "first" | "second">("all");
  const [selectedRound, setSelectedRound] = useState<number>(23);
  const [roundListSort, setRoundListSort] = useState<"position" | "year">("position");

  // Modal state for clicking an edition in "Todas as edições na Xª rodada"
  const [modalState, setModalState] = useState<{ year: number; round: number } | null>(null);

  const analytics = useMemo(
    () =>
      computeClubAnalytics(team.id, allSeasons, {
        fromYear,
        toYear,
        venue,
        half,
      }),
    [team.id, allSeasons, fromYear, toYear, venue, half]
  );

  const defaultTrajectoryYears = useMemo(() => {
    const set = new Set<number>();
    if (analytics.bestFinish?.years.length) {
      set.add(analytics.bestFinish.years[analytics.bestFinish.years.length - 1]);
    }
    if (analytics.participatedYears.length) {
      set.add(analytics.participatedYears[analytics.participatedYears.length - 1]);
    }
    if (analytics.worstFinish?.years.length) {
      set.add(analytics.worstFinish.years[analytics.worstFinish.years.length - 1]);
    }
    return Array.from(set).slice(0, 3);
  }, [analytics.bestFinish, analytics.worstFinish, analytics.participatedYears]);

  const [customTrajectoryYears, setCustomTrajectoryYears] = useState<number[] | null>(null);
  const activeTrajectoryYears = useMemo(() => {
    const base = customTrajectoryYears ?? defaultTrajectoryYears;
    return base.filter((y) => analytics.participatedYears.includes(y));
  }, [customTrajectoryYears, defaultTrajectoryYears, analytics.participatedYears]);

  const availableOpponents = useMemo(
    () => TEAMS.filter((t) => t.id !== team.id),
    [team.id]
  );
  const defaultOpponent = useMemo(() => {
    if (team.id === "gremio") return "internacional";
    if (team.id === "internacional") return "gremio";
    if (team.id === "flamengo") return "palmeiras";
    return availableOpponents[0]?.id ?? "flamengo";
  }, [team.id, availableOpponents]);

  const [opponentId, setOpponentId] = useState<string>(defaultOpponent);

  const filteredSeasons = useMemo(
    () => allSeasons.filter((s) => s.year >= fromYear && s.year <= toYear),
    [allSeasons, fromYear, toYear]
  );

  const h2h = useMemo(
    () => computeHeadToHead(team.id, opponentId, filteredSeasons),
    [team.id, opponentId, filteredSeasons]
  );

  const currentRoundExtreme = analytics.roundExtremes[selectedRound - 1];
  const opponentTeam = TEAMS_BY_ID[opponentId];

  const sortedSnapshots = useMemo(() => {
    if (!currentRoundExtreme) return [];
    const list = [...currentRoundExtreme.snapshots];
    if (roundListSort === "year") {
      return list.sort((a, b) => b.year - a.year);
    }
    return list.sort((a, b) => a.position - b.position || b.points - a.points);
  }, [currentRoundExtreme, roundListSort]);

  const maxPointsAtRound = useMemo(() => {
    if (!sortedSnapshots.length) return 1;
    return Math.max(1, ...sortedSnapshots.map((s) => s.points));
  }, [sortedSnapshots]);

  const divisionOptions: SegmentedOption<string>[] = useMemo(
    () => competitions.map((c) => ({ value: c.id, label: c.shortName })),
    [competitions]
  );

  const teamOptions = useMemo(
    () =>
      TEAMS.map((t) => ({
        value: t.id,
        label: t.name,
        sublabel: t.state,
        iconUrl: t.logo,
      })),
    []
  );

  const opponentOptions = useMemo(
    () =>
      availableOpponents.map((op) => ({
        value: op.id,
        label: op.shortName,
        sublabel: op.state,
        iconUrl: op.logo,
      })),
    [availableOpponents]
  );

  const yearOptions = useMemo(
    () => allYears.map((y) => ({ value: y, label: String(y) })),
    [allYears]
  );

  const toggleTrajectoryYear = (year: number) => {
    const current = activeTrajectoryYears;
    if (current.includes(year)) {
      setCustomTrajectoryYears(current.filter((y) => y !== year));
    } else if (current.length < 4) {
      setCustomTrajectoryYears([...current, year]);
    } else {
      setCustomTrajectoryYears([...current.slice(1), year]);
    }
  };

  // Left-click -> modal; Cmd/Ctrl/Alt/Shift + click or middle-click -> open full table in new tab
  const handleEditionClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    editionYear: number,
    editionRound: number
  ) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button === 1) {
      e.preventDefault();
      window.open(
        `/?divisao=${competitionId}&ano=${editionYear}&rodada=${editionRound}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    e.preventDefault();
    setModalState({ year: editionYear, round: editionRound });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-8"
    >
      {/* Top Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/times"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Todos os clubes
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            options={divisionOptions}
            value={competitionId}
            onChange={(val) => {
              setCompetitionId(val);
              setCustomTrajectoryYears(null);
            }}
            layoutId="club-division-pill"
          />

          <CustomSelect
            options={teamOptions}
            value={team.id}
            onChange={(id) => router.push(`/times/${id}?divisao=${competitionId}`)}
            ariaLabel="Trocar de clube"
            searchable
            searchPlaceholder="Buscar clube..."
            align="right"
            compact
            triggerClassName="min-w-[175px]"
            menuClassName="w-[240px]"
          />
        </div>
      </div>

      {/* Editorial Club Header */}
      <section className="border-b border-[#141413]/15 pb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <ClubBadge team={team} size="lg" />
            <div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="font-serif text-[36px] font-medium leading-none tracking-[-0.025em] text-[#141413] sm:text-[44px]">
                  {team.name}
                </h1>
                <span className="font-mono text-[12px] text-[#8A877F]">{team.state}</span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#66645E]">
                <span className="font-mono tabular-nums font-medium text-[#141413]">
                  {analytics.seasonsPlayed} / {toYear - fromYear + 1} temporadas na{" "}
                  {competitionId === "serie-a" ? "Série A" : "Série B"}
                </span>
                {analytics.titles.length > 0 && (
                  <span className="font-mono text-[12px] font-medium text-[#92400E]">
                    · Campeão em {analytics.titles.join(", ")}
                  </span>
                )}
                {analytics.missedYears.length > 0 && (
                  <span className="text-[12px] text-[#8A877F]">
                    ·{" "}
                    {analytics.missedYears.length === 1
                      ? `${analytics.missedYears[0]} fora das médias`
                      : `${analytics.missedYears.length} ausências fora das médias`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Custom Period Selector */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <span className="font-mono text-[11px] uppercase text-[#8A877F]">Período</span>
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
              menuClassName="min-w-[96px]"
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
              menuClassName="min-w-[96px]"
            />
          </div>
        </div>

        {/* Cross-calculation Filters */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              options={VENUE_OPTIONS}
              value={venue}
              onChange={setVenue}
              layoutId="club-venue-pill"
            />
            <SegmentedControl
              options={HALF_OPTIONS}
              value={half}
              onChange={setHalf}
              layoutId="club-half-pill"
            />
          </div>
          <span className="font-mono tabular-nums text-[11.5px] text-[#8A877F]">
            {analytics.matches} partidas no recorte
          </span>
        </div>
      </section>

      {analytics.seasonsPlayed === 0 ? (
        <div className="rounded-lg border border-[#E6E3DB] bg-white p-12 text-center text-[14px] text-[#66645E]">
          {team.name} não participou da {competitionId === "serie-a" ? "Série A" : "Série B"}{" "}
          entre {fromYear} e {toYear}. Alterne a divisão ou ajuste o período acima.
        </div>
      ) : (
        <>
          {/* Editorial Stat Strip */}
          <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] border-b border-[#E6E3DB] pb-6 md:grid-cols-5 md:divide-x md:divide-y-0">
            <div className="pb-4 pr-4 md:pb-0">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
                Gols Pró
              </span>
              <div className="font-serif tabular-nums mt-1 text-[38px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                {analytics.goalsFor}
              </div>
              <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
                {formatDecimal(analytics.avgGoalsForPerSeason, 1)}/temp ·{" "}
                {formatDecimal(analytics.avgGoalsForPerMatch, 2)}/jogo
              </p>
            </div>

            <div className="pb-4 pl-4 md:px-5 md:pb-0">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
                Gols Contra / Saldo
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-serif tabular-nums text-[38px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                  {analytics.goalsAgainst}
                </span>
                <span
                  className={cn(
                    "font-mono tabular-nums text-[12.5px] font-semibold",
                    analytics.goalDiff > 0
                      ? "text-[#146C43]"
                      : analytics.goalDiff < 0
                      ? "text-[#B91C1C]"
                      : "text-[#66645E]"
                  )}
                >
                  {analytics.goalDiff > 0 ? `+${analytics.goalDiff}` : analytics.goalDiff}
                </span>
              </div>
              <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
                {formatDecimal(analytics.avgGoalsAgainstPerMatch, 2)} sofridos/jogo
              </p>
            </div>

            <div className="py-4 pr-4 md:px-5 md:py-0">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
                Pontos
              </span>
              <div className="font-serif tabular-nums mt-1 text-[38px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                {analytics.points}
              </div>
              <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
                {formatDecimal(analytics.avgPointsPerSeason, 1)} pts / temporada
              </p>
            </div>

            <div className="py-4 pl-4 md:px-5 md:py-0">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
                Aproveitamento
              </span>
              <div className="font-serif tabular-nums mt-1 text-[38px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                {formatDecimal(analytics.efficiency, 1)}%
              </div>
              <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
                {analytics.wins}V · {analytics.draws}E · {analytics.losses}D
              </p>
            </div>

            <div className="col-span-2 pt-4 md:col-span-1 md:pl-5 md:pt-0">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
                Posição Média
              </span>
              <div className="font-serif tabular-nums mt-1 text-[38px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                {formatDecimal(analytics.avgPosition, 1)}º
              </div>
              <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
                G4 {analytics.g4Count}× · Z4 {analytics.z4Count}× · Melhor{" "}
                {analytics.bestFinish?.position}º
              </p>
            </div>
          </section>

          {/* Subtle Brasileirão Qualifications & Relegations Strip */}
          <section className="rounded-lg border border-[#E6E3DB] bg-white px-4 py-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-[#8A877F]">
                Classificações & Rebaixamentos · via Brasileirão{" "}
                {competitionId === "serie-a" ? "Série A" : "Série B"}
              </span>
              <span className="font-mono text-[10px] text-[#9A978F]">
                Clique no ano para ver a tabela
              </span>
            </div>

            <div className="divide-y divide-[#EFECE5] text-[12.5px]">
              {competitionId === "serie-a" ? (
                <>
                  {/* Libertadores via Brasileirão */}
                  <div className="flex flex-col gap-1.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-[3px] bg-[#146C43]" />
                      <span className="font-medium text-[#141413]">
                        Libertadores{" "}
                        <span className="font-normal text-[#8A877F]">(via Brasileirão)</span>
                      </span>
                      <span className="font-mono tabular-nums rounded-[4px] bg-[#146C43]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#146C43]">
                        {analytics.libertadoresViaLeagueYears.length}×
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {analytics.libertadoresViaLeagueYears.length === 0 ? (
                        <span className="font-mono text-[11.5px] text-[#9A978F]">—</span>
                      ) : (
                        analytics.libertadoresViaLeagueYears.map((y) => (
                          <a
                            key={y}
                            href={`/?divisao=serie-a&ano=${y}&rodada=38`}
                            onClick={(e) => handleEditionClick(e, y, 38)}
                            onAuxClick={(e) => {
                              if (e.button === 1) {
                                e.preventDefault();
                                window.open(
                                  `/?divisao=serie-a&ano=${y}&rodada=38`,
                                  "_blank",
                                  "noopener,noreferrer"
                                );
                              }
                            }}
                            className="font-mono tabular-nums rounded-[4px] border border-[#E6E3DB] bg-[#FAF9F6] px-1.5 py-0.5 text-[11px] font-medium text-[#141413] transition-colors hover:border-[#146C43] hover:text-[#146C43]"
                          >
                            {y}
                          </a>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Sul-Americana via Brasileirão */}
                  <div className="flex flex-col gap-1.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-[3px] bg-[#2B6CB0]" />
                      <span className="font-medium text-[#141413]">
                        Sul-Americana{" "}
                        <span className="font-normal text-[#8A877F]">(via Brasileirão)</span>
                      </span>
                      <span className="font-mono tabular-nums rounded-[4px] bg-[#F2F0EA] px-1.5 py-0.5 text-[11px] font-semibold text-[#141413]">
                        {analytics.sulAmericanaViaLeagueYears.length}×
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {analytics.sulAmericanaViaLeagueYears.length === 0 ? (
                        <span className="font-mono text-[11.5px] text-[#9A978F]">—</span>
                      ) : (
                        analytics.sulAmericanaViaLeagueYears.map((y) => (
                          <a
                            key={y}
                            href={`/?divisao=serie-a&ano=${y}&rodada=38`}
                            onClick={(e) => handleEditionClick(e, y, 38)}
                            onAuxClick={(e) => {
                              if (e.button === 1) {
                                e.preventDefault();
                                window.open(
                                  `/?divisao=serie-a&ano=${y}&rodada=38`,
                                  "_blank",
                                  "noopener,noreferrer"
                                );
                              }
                            }}
                            className="font-mono tabular-nums rounded-[4px] border border-[#E6E3DB] bg-[#FAF9F6] px-1.5 py-0.5 text-[11px] font-medium text-[#141413] transition-colors hover:border-[#141413]"
                          >
                            {y}
                          </a>
                        ))
                      )}
                    </div>
                  </div>
                </>
              ) : (
                /* Série B: Acessos à Série A */
                <div className="flex flex-col gap-1.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-[3px] bg-[#146C43]" />
                    <span className="font-medium text-[#141413]">Acessos à Série A (G4)</span>
                    <span className="font-mono tabular-nums rounded-[4px] bg-[#146C43]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#146C43]">
                      {analytics.promotionYears.length}×
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {analytics.promotionYears.length === 0 ? (
                      <span className="font-mono text-[11.5px] text-[#9A978F]">—</span>
                    ) : (
                      analytics.promotionYears.map((y) => (
                        <a
                          key={y}
                          href={`/?divisao=serie-b&ano=${y}&rodada=38`}
                          onClick={(e) => handleEditionClick(e, y, 38)}
                          onAuxClick={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              window.open(
                                `/?divisao=serie-b&ano=${y}&rodada=38`,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            }
                          }}
                          className="font-mono tabular-nums rounded-[4px] border border-[#E6E3DB] bg-[#FAF9F6] px-1.5 py-0.5 text-[11px] font-medium text-[#141413] transition-colors hover:border-[#146C43] hover:text-[#146C43]"
                        >
                          {y}
                        </a>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Rebaixamentos (Série A & B) */}
              <div className="flex flex-col gap-1.5 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-[3px] bg-[#B91C1C]" />
                  <span className="font-medium text-[#141413]">
                    {competitionId === "serie-a"
                      ? "Rebaixamentos à Série B (Z4)"
                      : "Rebaixamentos à Série C (Z4)"}
                  </span>
                  <span className="font-mono tabular-nums rounded-[4px] bg-[#FEE2E2] px-1.5 py-0.5 text-[11px] font-semibold text-[#991B1B]">
                    {analytics.relegationYears.length}×
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {analytics.relegationYears.length === 0 ? (
                    <span className="font-mono text-[11.5px] text-[#9A978F]">—</span>
                  ) : (
                    analytics.relegationYears.map((y) => (
                      <a
                        key={y}
                        href={`/?divisao=${competitionId}&ano=${y}&rodada=38`}
                        onClick={(e) => handleEditionClick(e, y, 38)}
                        onAuxClick={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            window.open(
                              `/?divisao=${competitionId}&ano=${y}&rodada=38`,
                              "_blank",
                              "noopener,noreferrer"
                            );
                          }
                        }}
                        className="font-mono tabular-nums rounded-[4px] border border-[#E6E3DB] bg-[#FAF9F6] px-1.5 py-0.5 text-[11px] font-medium text-[#141413] transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C]"
                      >
                        {y}
                      </a>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Trophy Cabinet */}
          <TrophyCabinet teamId={team.id} teamName={team.name} />

          {/* Cross-Season Round Explorer */}
          <section className="space-y-5 border-b border-[#E6E3DB] pb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                Análise Cruzada · Rodadas 1 a 38
              </p>
              <h2 className="font-serif mt-0.5 text-[26px] font-medium tracking-[-0.02em] text-[#141413]">
                Extremos por rodada
              </h2>
            </div>

            <div className="space-y-4 rounded-lg border border-[#E6E3DB] bg-white p-5">
              <RoundSelector
                round={selectedRound}
                totalRounds={38}
                onChange={setSelectedRound}
                rightSlot={
                  <div className="flex items-center gap-4 text-[11px] text-[#66645E]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#146C43]" /> Melhor
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#141413]" /> Média
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#B91C1C]" /> Pior
                    </span>
                  </div>
                }
              />

              <div className="border-t border-[#EFECE5] pt-3">
                <ClubRoundChart
                  roundExtremes={analytics.roundExtremes}
                  selectedRound={selectedRound}
                  onSelectRound={setSelectedRound}
                  accentColor={team.color}
                />
              </div>
            </div>

            {currentRoundExtreme && currentRoundExtreme.snapshots.length > 0 && (
              <div className="space-y-5">
                {/* Round R Summary Hairline Row */}
                <div className="grid grid-cols-2 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="p-4">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#8A877F]">
                      Melhor na R{selectedRound}
                    </span>
                    <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#146C43]">
                      {currentRoundExtreme.bestPosition}º
                    </div>
                    <p className="font-mono tabular-nums mt-1.5 text-[11.5px] text-[#66645E]">
                      {currentRoundExtreme.bestYears.join(", ")}
                    </p>
                  </div>

                  <div className="p-4">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#8A877F]">
                      Pior na R{selectedRound}
                    </span>
                    <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#B91C1C]">
                      {currentRoundExtreme.worstPosition}º
                    </div>
                    <p className="font-mono tabular-nums mt-1.5 text-[11.5px] text-[#66645E]">
                      {currentRoundExtreme.worstYears.join(", ")}
                    </p>
                  </div>

                  <div className="p-4">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#8A877F]">
                      Média na R{selectedRound}
                    </span>
                    <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#141413]">
                      {formatDecimal(currentRoundExtreme.avgPosition, 1)}º
                    </div>
                    <p className="font-mono tabular-nums mt-1.5 text-[11.5px] text-[#66645E]">
                      {currentRoundExtreme.snapshots.length} temporadas
                    </p>
                  </div>

                  <div className="p-4">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#8A877F]">
                      Pontos médios (R{selectedRound})
                    </span>
                    <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#141413]">
                      {formatDecimal(currentRoundExtreme.avgPoints, 1)}
                    </div>
                    <p className="font-mono tabular-nums mt-1.5 text-[11.5px] text-[#66645E]">
                      {currentRoundExtreme.bestPoints} máx · {currentRoundExtreme.worstPoints} mín
                    </p>
                  </div>
                </div>

                {/* Redesigned "Todas as edições na Xª rodada" Editorial Table */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[14px] font-semibold text-[#141413]">
                        Todas as edições na {selectedRound}ª rodada
                      </h3>
                      <p className="text-[11.5px] text-[#8A877F]">
                        Clique para abrir a tabela em modal · ⌘/Alt ou botão do meio abre em nova
                        aba
                      </p>
                    </div>
                    <SegmentedControl
                      options={ROUND_LIST_SORT}
                      value={roundListSort}
                      onChange={setRoundListSort}
                      layoutId="round-editions-sort"
                    />
                  </div>

                  <div className="overflow-hidden rounded-lg border border-[#E6E3DB] bg-white">
                    <div className="divide-y divide-[#EFECE5]">
                      {sortedSnapshots.map((snap) => {
                        const pct = (snap.points / maxPointsAtRound) * 100;
                        const href = `/?divisao=${competitionId}&ano=${snap.year}&rodada=${selectedRound}`;
                        const isTop4 = snap.position <= 4;
                        const isBottom4 = snap.position >= 17;

                        return (
                          <a
                            key={snap.year}
                            href={href}
                            onClick={(e) => handleEditionClick(e, snap.year, selectedRound)}
                            onAuxClick={(e) => {
                              if (e.button === 1) {
                                e.preventDefault();
                                window.open(href, "_blank", "noopener,noreferrer");
                              }
                            }}
                            className="group grid grid-cols-[54px_52px_1fr_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#F7F6F2] sm:grid-cols-[60px_58px_1fr_110px_64px_92px]"
                          >
                            <span className="font-mono tabular-nums text-[13.5px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                              {snap.year}
                            </span>

                            <span
                              className={cn(
                                "font-mono tabular-nums inline-flex w-10 items-center justify-center rounded-[4px] py-0.5 text-[12px] font-semibold",
                                snap.position === 1
                                  ? "bg-[#FEF3C7] text-[#92400E]"
                                  : isTop4
                                  ? "bg-[#146C43]/10 text-[#146C43]"
                                  : isBottom4
                                  ? "bg-[#B91C1C]/10 text-[#B91C1C]"
                                  : "bg-[#F2F0EA] text-[#141413]"
                              )}
                            >
                              {snap.position}º
                            </span>

                            {/* Points bar */}
                            <div className="flex items-center gap-3">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFECE5]">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all duration-300",
                                    isTop4
                                      ? "bg-[#146C43]"
                                      : isBottom4
                                      ? "bg-[#B91C1C]"
                                      : "bg-[#141413]/65"
                                  )}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums w-12 text-right text-[12.5px] font-semibold text-[#141413]">
                                {snap.points} pts
                              </span>
                            </div>

                            <span className="font-mono tabular-nums hidden text-right text-[11.5px] text-[#66645E] sm:inline">
                              {snap.wins}V {snap.draws}E {snap.losses}D
                            </span>

                            <span
                              className={cn(
                                "font-mono tabular-nums hidden text-right text-[11.5px] font-medium sm:inline",
                                snap.goalDiff > 0
                                  ? "text-[#146C43]"
                                  : snap.goalDiff < 0
                                  ? "text-[#B91C1C]"
                                  : "text-[#8A877F]"
                              )}
                            >
                              SG {snap.goalDiff > 0 ? `+${snap.goalDiff}` : snap.goalDiff}
                            </span>

                            <span className="hidden items-center justify-end gap-1 text-[11.5px] font-medium text-[#8A877F] transition-colors group-hover:text-[#141413] sm:inline-flex">
                              <Table2 className="h-3.5 w-3.5" />
                              Ver tabela
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Split: Campaign Comparator + Head-to-Head */}
          <div className="grid grid-cols-1 gap-8 border-b border-[#E6E3DB] pb-8 lg:grid-cols-12">
            {/* Trajectory Comparator */}
            <section className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                Sobreposição · Até 4 edições
              </p>
              <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
                Comparador de campanhas
              </h2>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {analytics.seasonSummaries.map((s) => {
                  const idx = activeTrajectoryYears.indexOf(s.year);
                  const active = idx !== -1;
                  const color = active
                    ? TRAJECTORY_PALETTE[idx % TRAJECTORY_PALETTE.length]
                    : undefined;
                  return (
                    <button
                      key={s.year}
                      type="button"
                      onClick={() => toggleTrajectoryYear(s.year)}
                      className={cn(
                        "font-mono tabular-nums cursor-pointer rounded-[4px] border px-2 py-1 text-[11.5px] font-medium transition-colors",
                        active
                          ? "border-transparent text-white"
                          : "border-[#E6E3DB] bg-white text-[#66645E] hover:border-[#141413] hover:text-[#141413]"
                      )}
                      style={active ? { backgroundColor: color } : undefined}
                    >
                      {s.year} ({s.position}º)
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-lg border border-[#E6E3DB] bg-white p-4">
                <ClubTrajectoryChart
                  seasons={analytics.seasonSummaries}
                  selectedYears={activeTrajectoryYears}
                  palette={TRAJECTORY_PALETTE}
                />
              </div>
            </section>

            {/* Head-to-Head */}
            <section className="lg:col-span-5 lg:border-l lg:border-[#E6E3DB] lg:pl-7">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                    {competitionId === "serie-a" ? "Série A" : "Série B"} ({fromYear}–{toYear})
                  </p>
                  <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
                    Confronto direto
                  </h2>
                </div>

                <CustomSelect
                  options={opponentOptions}
                  value={opponentId}
                  onChange={setOpponentId}
                  ariaLabel="Selecionar adversário"
                  searchable
                  searchPlaceholder="Buscar adversário..."
                  align="right"
                  compact
                  triggerClassName="max-w-[175px]"
                  menuClassName="w-[230px]"
                />
              </div>

              {h2h.played === 0 ? (
                <div className="mt-10 text-center text-[13px] text-[#8A877F]">
                  Sem confrontos nesta divisão e período.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div>
                    <div className="font-mono tabular-nums flex items-center justify-between text-[13px] font-semibold">
                      <span className="text-[#146C43]">{h2h.wins}V</span>
                      <span className="text-[#66645E]">{h2h.draws}E</span>
                      <span className="text-[#B91C1C]">{h2h.losses}D</span>
                    </div>
                    <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-xs bg-[#EFECE5]">
                      <div
                        className="bg-[#146C43] transition-all duration-300"
                        style={{ width: `${(h2h.wins / h2h.played) * 100}%` }}
                      />
                      <div
                        className="bg-[#C7C3B8] transition-all duration-300"
                        style={{ width: `${(h2h.draws / h2h.played) * 100}%` }}
                      />
                      <div
                        className="bg-[#B91C1C] transition-all duration-300"
                        style={{ width: `${(h2h.losses / h2h.played) * 100}%` }}
                      />
                    </div>
                    <div className="font-mono tabular-nums mt-2 flex items-center justify-between text-[11.5px] text-[#66645E]">
                      <span>{h2h.played} jogos</span>
                      <span>
                        Gols {h2h.goalsFor}–{h2h.goalsAgainst}
                      </span>
                      <span>{formatDecimal(h2h.efficiency, 0)}% aprov.</span>
                    </div>
                  </div>

                  <div className="font-mono tabular-nums grid grid-cols-2 divide-x divide-[#E6E3DB] border-y border-[#E6E3DB] py-2.5 text-[12px]">
                    <div className="pr-3">
                      <span className="block text-[10px] uppercase text-[#8A877F]">Em casa</span>
                      <span className="font-semibold text-[#141413]">
                        {h2h.homeWins}V · {h2h.homeDraws}E · {h2h.homeLosses}D
                      </span>
                    </div>
                    <div className="pl-3">
                      <span className="block text-[10px] uppercase text-[#8A877F]">Fora</span>
                      <span className="font-semibold text-[#141413]">
                        {h2h.awayWins}V · {h2h.awayDraws}E · {h2h.awayLosses}D
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                      <span>Todos os {h2h.matches.length} confrontos</span>
                      <span>Role até o 1º jogo</span>
                    </div>
                    <div className="max-h-[340px] divide-y divide-[#EFECE5] overflow-y-auto pr-1 text-[12px]">
                      {h2h.matches.map((m, i) => (
                        <div
                          key={`${m.year}-${m.round}-${i}`}
                          className="flex items-center justify-between py-2"
                        >
                          <div className="font-mono flex items-center gap-2 text-[#66645E]">
                            <span className="font-semibold text-[#141413]">{m.year}</span>
                            <span className="text-[10.5px] text-[#8A877F]">
                              R{String(m.round).padStart(2, "0")} · {m.isHome ? "C" : "F"} ·{" "}
                              {formatDateBR(m.date)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono tabular-nums font-semibold text-[#141413]">
                              {team.code} {m.teamGoals}–{m.opponentGoals}{" "}
                              {opponentTeam?.code ?? ""}
                            </span>
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                m.result === "W"
                                  ? "bg-[#146C43]"
                                  : m.result === "D"
                                  ? "bg-[#C7C3B8]"
                                  : "bg-[#B91C1C]"
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Season-by-Season Table */}
          <section className="space-y-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                Registro Completo
              </p>
              <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
                Temporada a temporada
              </h2>
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#E6E3DB] bg-white">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#66645E]">
                    <th className="py-2.5 pl-5 pr-2">Ano</th>
                    <th className="px-2 py-2.5 text-right">Pos.</th>
                    <th className="px-2 py-2.5 text-right font-semibold text-[#141413]">Pts</th>
                    <th className="px-2 py-2.5 text-right">J</th>
                    <th className="px-2 py-2.5 text-right">V</th>
                    <th className="px-2 py-2.5 text-right">E</th>
                    <th className="px-2 py-2.5 text-right">D</th>
                    <th className="px-2 py-2.5 text-right">GP</th>
                    <th className="px-2 py-2.5 text-right">GC</th>
                    <th className="px-2 py-2.5 text-right">SG</th>
                    <th className="px-2 py-2.5 text-right">%</th>
                    <th className="py-2.5 pl-2 pr-5 text-right">Tabela</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums divide-y divide-[#EFECE5] text-[13px]">
                  {[...analytics.seasonSummaries].reverse().map((s) => (
                    <tr key={s.year} className="transition-colors hover:bg-[#F7F6F2]">
                      <td className="py-2.5 pl-5 pr-2 font-semibold text-[#141413]">
                        {s.year}
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        <span
                          className={cn(
                            "font-semibold",
                            s.position === 1
                              ? "text-[#92400E]"
                              : s.position <= 4
                              ? "text-[#146C43]"
                              : s.position >= 17
                              ? "text-[#B91C1C]"
                              : "text-[#141413]"
                          )}
                        >
                          {s.position}º
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-right font-semibold text-[#141413]">
                        {s.points}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">{s.played}</td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">{s.wins}</td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">{s.draws}</td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">{s.losses}</td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">{s.goalsFor}</td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">{s.goalsAgainst}</td>
                      <td
                        className={cn(
                          "px-2 py-2.5 text-right font-medium",
                          s.goalDiff > 0
                            ? "text-[#146C43]"
                            : s.goalDiff < 0
                            ? "text-[#B91C1C]"
                            : "text-[#66645E]"
                        )}
                      >
                        {s.goalDiff > 0 ? `+${s.goalDiff}` : s.goalDiff}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[#66645E]">
                        {formatDecimal(s.efficiency, 0)}%
                      </td>
                      <td className="py-2.5 pl-2 pr-5 text-right">
                        <a
                          href={`/?divisao=${competitionId}&ano=${s.year}&rodada=38`}
                          onClick={(e) => handleEditionClick(e, s.year, 38)}
                          onAuxClick={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              window.open(
                                `/?divisao=${competitionId}&ano=${s.year}&rodada=38`,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            }
                          }}
                          className="font-sans inline-flex items-center gap-0.5 text-[12px] font-medium text-[#146C43] hover:underline"
                        >
                          Ver
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Standings Modal */}
      <StandingsModal
        open={modalState !== null}
        onClose={() => setModalState(null)}
        competitionId={competitionId}
        year={modalState?.year ?? maxYear}
        initialRound={modalState?.round ?? selectedRound}
        highlightTeamId={team.id}
      />
    </motion.div>
  );
}

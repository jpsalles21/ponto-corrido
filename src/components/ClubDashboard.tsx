"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, RotateCcw, Table2 } from "lucide-react";
import {
  getAvailableYears,
  getClubTrophies,
  getCompetitions,
  getSeasons,
  TEAMS,
  TEAMS_BY_ID,
} from "@/lib/data-loader";
import {
  computeClubAnalytics,
  computeClubBiggestWin,
  computeHeadToHead,
  computeTopOpponents,
} from "@/lib/standings";
import type { Team } from "@/lib/types";
import { cn, formatDateBR, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { ClubRoundChart } from "./ClubRoundChart";
import { ClubTrajectoryChart } from "./ClubTrajectoryChart";
import { CustomSelect } from "./CustomSelect";
import { RoundSelector } from "./RoundSelector";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";
import { StandingsModal } from "./StandingsModal";
import { StateFlag } from "./StateFlag";
import { TrophyCabinet } from "./TrophyCabinet";

type ClubTab = "overview" | "rounds" | "seasons" | "h2h";

const TABS: { id: ClubTab; label: string }[] = [
  { id: "overview", label: "Visão Geral" },
  { id: "rounds", label: "Por Rodada (1–38)" },
  { id: "seasons", label: "Temporadas & Evolução" },
  { id: "h2h", label: "Confronto Direto" },
];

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

const H2H_RESULT_FILTER: SegmentedOption<"all" | "W" | "D" | "L">[] = [
  { value: "all", label: "Todos" },
  { value: "W", label: "Vitórias" },
  { value: "D", label: "Empates" },
  { value: "L", label: "Derrotas" },
];

const H2H_VENUE_FILTER: SegmentedOption<"all" | "home" | "away">[] = [
  { value: "all", label: "Casa & Fora" },
  { value: "home", label: "Casa" },
  { value: "away", label: "Fora" },
];

type SeasonTableSort = "year" | "position" | "points" | "goalsFor" | "goalsAgainst" | "goalDiff" | "efficiency";

const TRAJECTORY_PALETTE = ["#141413", "#146C43", "#B47B00", "#B91C1C"];

interface ClubDashboardProps {
  team: Team;
}

export function ClubDashboard({ team }: ClubDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const competitions = useMemo(() => getCompetitions(), []);

  // Participations across divisions for hero context
  const serieACount = useMemo(
    () => getSeasons("serie-a").filter((s) => s.teams.includes(team.id)).length,
    [team.id]
  );
  const serieBCount = useMemo(
    () => getSeasons("serie-b").filter((s) => s.teams.includes(team.id)).length,
    [team.id]
  );
  const totalTrophies = useMemo(
    () => getClubTrophies(team.id).reduce((sum, e) => sum + e.count, 0),
    [team.id]
  );

  const defaultDivision = useMemo(() => {
    const param = searchParams.get("divisao");
    if (param === "serie-a" || param === "serie-b") return param;
    return serieACount > 0 ? "serie-a" : "serie-b";
  }, [searchParams, serieACount]);

  const [competitionId, setCompetitionId] = useState<string>(defaultDivision);
  const [activeTab, setActiveTab] = useState<ClubTab>("overview");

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
  const [seasonSort, setSeasonSort] = useState<SeasonTableSort>("year");
  const [seasonSortAsc, setSeasonSortAsc] = useState<boolean>(false);
  const [h2hResultFilter, setH2hResultFilter] = useState<"all" | "W" | "D" | "L">("all");
  const [h2hVenueFilter, setH2hVenueFilter] = useState<"all" | "home" | "away">("all");

  const [modalState, setModalState] = useState<{ year: number; round: number } | null>(null);

  const hasCustomFilter =
    fromYear !== minYear || toYear !== maxYear || venue !== "all" || half !== "all";

  const resetFilters = () => {
    setFromYear(minYear);
    setToYear(maxYear);
    setVenue("all");
    setHalf("all");
  };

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

  const filteredSeasons = useMemo(
    () => allSeasons.filter((s) => s.year >= fromYear && s.year <= toYear),
    [allSeasons, fromYear, toYear]
  );

  const biggestWin = useMemo(
    () => computeClubBiggestWin(team.id, filteredSeasons),
    [team.id, filteredSeasons]
  );

  const bestSeasonByPoints = useMemo(() => {
    if (analytics.seasonSummaries.length === 0) return null;
    return [...analytics.seasonSummaries].sort(
      (a, b) => b.points - a.points || a.position - b.position
    )[0];
  }, [analytics.seasonSummaries]);

  const topScoringSeason = useMemo(() => {
    if (analytics.seasonSummaries.length === 0) return null;
    return [...analytics.seasonSummaries].sort(
      (a, b) => b.goalsFor - a.goalsFor || b.year - a.year
    )[0];
  }, [analytics.seasonSummaries]);

  const bestDefenseSeason = useMemo(() => {
    if (analytics.seasonSummaries.length === 0) return null;
    return [...analytics.seasonSummaries].sort(
      (a, b) => a.goalsAgainst - b.goalsAgainst || b.year - a.year
    )[0];
  }, [analytics.seasonSummaries]);

  const topOpponents = useMemo(
    () => computeTopOpponents(team.id, filteredSeasons, 6),
    [team.id, filteredSeasons]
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
    return topOpponents[0]?.opponentId ?? availableOpponents[0]?.id ?? "flamengo";
  }, [team.id, topOpponents, availableOpponents]);

  const [opponentId, setOpponentId] = useState<string>(defaultOpponent);

  const h2h = useMemo(
    () => computeHeadToHead(team.id, opponentId, filteredSeasons),
    [team.id, opponentId, filteredSeasons]
  );

  const h2hBiggestWin = useMemo(() => {
    const wins = h2h.matches.filter((m) => m.result === "W");
    if (wins.length === 0) return null;
    return wins.sort(
      (a, b) =>
        b.teamGoals - b.opponentGoals - (a.teamGoals - a.opponentGoals) ||
        b.teamGoals - a.teamGoals
    )[0];
  }, [h2h.matches]);

  const h2hBiggestLoss = useMemo(() => {
    const losses = h2h.matches.filter((m) => m.result === "L");
    if (losses.length === 0) return null;
    return losses.sort(
      (a, b) =>
        b.opponentGoals - b.teamGoals - (a.opponentGoals - a.teamGoals) ||
        b.opponentGoals - a.opponentGoals
    )[0];
  }, [h2h.matches]);

  const filteredH2hMatches = useMemo(() => {
    return h2h.matches.filter((m) => {
      if (h2hResultFilter !== "all" && m.result !== h2hResultFilter) return false;
      if (h2hVenueFilter === "home" && !m.isHome) return false;
      if (h2hVenueFilter === "away" && m.isHome) return false;
      return true;
    });
  }, [h2h.matches, h2hResultFilter, h2hVenueFilter]);

  const sortedSeasonSummaries = useMemo(() => {
    return [...analytics.seasonSummaries].sort((a, b) => {
      const diff = a[seasonSort] - b[seasonSort];
      return seasonSortAsc ? diff : -diff;
    });
  }, [analytics.seasonSummaries, seasonSort, seasonSortAsc]);

  const handleSeasonSort = (field: SeasonTableSort) => {
    if (seasonSort === field) {
      setSeasonSortAsc((p) => !p);
    } else {
      setSeasonSort(field);
      setSeasonSortAsc(field === "position" || field === "goalsAgainst");
    }
  };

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
    () =>
      competitions.map((c) => ({
        value: c.id,
        label:
          c.id === "serie-a"
            ? `Série A (${serieACount})`
            : `Série B (${serieBCount})`,
      })),
    [competitions, serieACount, serieBCount]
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

  const handleEditionClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    editionYear: number,
    editionRound: number
  ) => {
    const s = allSeasons.find((x) => x.year === editionYear);
    const targetRound = editionRound === 38 && s?.totalRounds ? s.totalRounds : editionRound;
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button === 1) {
      e.preventDefault();
      window.open(
        `/?divisao=${competitionId}&ano=${editionYear}&rodada=${targetRound}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    e.preventDefault();
    setModalState({ year: editionYear, round: targetRound });
  };

  const renderYearChips = (
    years: number[],
    hoverColor: "green" | "neutral" | "red"
  ) => {
    if (years.length === 0) {
      return <span className="font-mono text-[11.5px] text-[#9A978F]">—</span>;
    }
    return years.map((y) => {
      const s = allSeasons.find((x) => x.year === y);
      const finalR = s?.totalRounds ?? 38;
      const href = `/?divisao=${competitionId}&ano=${y}&rodada=${finalR}`;
      return (
        <a
          key={y}
          href={href}
          onClick={(e) => handleEditionClick(e, y, finalR)}
          onAuxClick={(e) => {
            if (e.button === 1) {
              e.preventDefault();
              window.open(href, "_blank", "noopener,noreferrer");
            }
          }}
          className={cn(
            "font-mono tabular-nums rounded-[4px] border border-[#E6E3DB] bg-[#FAF9F6] px-1.5 py-0.5 text-[11px] font-medium text-[#141413] transition-colors",
            hoverColor === "green" && "hover:border-[#146C43] hover:text-[#146C43]",
            hoverColor === "neutral" && "hover:border-[#141413]",
            hoverColor === "red" && "hover:border-[#B91C1C] hover:text-[#B91C1C]"
          )}
        >
          {y}
        </a>
      );
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      {/* Top Breadcrumb + Quick Club Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/times"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Todos os clubes
        </Link>

        <CustomSelect
          options={teamOptions}
          value={team.id}
          onChange={(id) => router.push(`/times/${id}?divisao=${competitionId}`)}
          ariaLabel="Trocar de clube"
          searchable
          searchPlaceholder="Ir para outro clube..."
          align="right"
          compact
          triggerClassName="min-w-[185px]"
          menuClassName="w-[240px]"
        />
      </div>

      {/* Signature Editorial Club Hero */}
      <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        {/* Subtle club identity hairline bar */}
        <div className="h-[3px] w-full" style={{ backgroundColor: team.color }} />

        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <ClubBadge team={team} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-serif text-[32px] font-medium leading-none tracking-[-0.025em] text-[#141413] sm:text-[40px]">
                    {team.name}
                  </h1>
                  <StateFlag state={team.state} size="sm" />
                </div>

                <div className="font-mono tabular-nums mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#66645E]">
                  <span>
                    <strong className="text-[#141413]">{analytics.seasonsPlayed}</strong> de{" "}
                    {toYear - fromYear + 1} temporadas na{" "}
                    {competitionId === "serie-a" ? "Série A" : "Série B"}
                  </span>
                  {totalTrophies > 0 && (
                    <>
                      <span className="text-[#D4D0C5]">·</span>
                      <span className="text-[#92400E]">
                        {totalTrophies}{" "}
                        {totalTrophies === 1 ? "título oficial" : "títulos oficiais"}
                      </span>
                    </>
                  )}
                  {analytics.missedYears.length > 0 && (
                    <>
                      <span className="text-[#D4D0C5]">·</span>
                      <span className="text-[#8A877F]">
                        {analytics.missedYears.length === 1
                          ? `${analytics.missedYears[0]} fora das médias`
                          : `${analytics.missedYears.length} ausências fora das médias`}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Division Switcher */}
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <SegmentedControl
                options={divisionOptions}
                value={competitionId}
                onChange={(val) => {
                  setCompetitionId(val);
                  setCustomTrajectoryYears(null);
                }}
                layoutId="club-division-pill"
                size="md"
              />
            </div>
          </div>

          {/* Internal Editorial Navigation Tabs */}
          <div className="mt-6 flex items-center gap-6 overflow-x-auto border-t border-[#EFECE5] pt-1">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative shrink-0 cursor-pointer py-3 text-[13.5px] font-medium transition-colors",
                    active ? "text-[#141413]" : "text-[#66645E] hover:text-[#141413]"
                  )}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <motion.span
                      layoutId="club-tab-underline"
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

      {/* Compact Contextual Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E3DB] bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
              Período
            </span>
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
              compact
              triggerClassName="font-mono tabular-nums font-semibold"
              menuClassName="min-w-[92px]"
            />
          </div>

          {activeTab === "overview" && (
            <>
              <span className="hidden h-4 w-[1px] bg-[#E6E3DB] sm:inline-block" />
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
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {hasCustomFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
            >
              <RotateCcw className="h-3 w-3" />
              Limpar filtros
            </button>
          )}
          <span className="font-mono tabular-nums text-[11px] text-[#8A877F]">
            {analytics.matches} jogos
          </span>
        </div>
      </div>

      {/* Empty Division State */}
      {analytics.seasonsPlayed === 0 ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-[#E6E3DB] bg-white p-10 text-center">
            <p className="text-[14px] text-[#66645E]">
              {team.name} não disputou a {competitionId === "serie-a" ? "Série A" : "Série B"}{" "}
              entre {fromYear} e {toYear}.
            </p>
            <button
              type="button"
              onClick={() => {
                setCompetitionId(competitionId === "serie-a" ? "serie-b" : "serie-a");
                resetFilters();
              }}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#141413] px-3.5 py-2 text-[12.5px] font-medium text-[#FAF9F6] hover:bg-[#2E2D2A]"
            >
              Ver {competitionId === "serie-a" ? "Série B" : "Série A"}
            </button>
          </div>
          {activeTab === "overview" && <TrophyCabinet teamId={team.id} teamName={team.name} />}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* ============================================================ */}
          {/* TAB 1: VISÃO GERAL                                           */}
          {/* ============================================================ */}
          {activeTab === "overview" && (
            <motion.div
              key="tab-overview"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-7"
            >
              {/* Main KPI Strip */}
              <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] rounded-xl border border-[#E6E3DB] bg-white md:grid-cols-5 md:divide-x md:divide-y-0">
                <div className="p-4 sm:p-5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Gols Pró
                  </span>
                  <div className="font-serif tabular-nums mt-1.5 text-[36px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                    {analytics.goalsFor}
                  </div>
                  <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgGoalsForPerSeason, 1)}/temp ·{" "}
                    {formatDecimal(analytics.avgGoalsForPerMatch, 2)}/jogo
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Gols Contra / SG
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="font-serif tabular-nums text-[36px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                      {analytics.goalsAgainst}
                    </span>
                    <span
                      className={cn(
                        "font-mono tabular-nums text-[12px] font-semibold",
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
                  <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgGoalsAgainstPerMatch, 2)} sofridos/jogo
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Pontos
                  </span>
                  <div className="font-serif tabular-nums mt-1.5 text-[36px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                    {analytics.points}
                  </div>
                  <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgPointsPerSeason, 1)} pts / temporada
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Aproveitamento
                  </span>
                  <div className="font-serif tabular-nums mt-1.5 text-[36px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                    {formatDecimal(analytics.efficiency, 1)}%
                  </div>
                  <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                    {analytics.wins}V · {analytics.draws}E · {analytics.losses}D
                  </p>
                </div>

                <div className="col-span-2 p-4 sm:p-5 md:col-span-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Posição Média
                  </span>
                  <div className="font-serif tabular-nums mt-1.5 text-[36px] font-medium leading-none tracking-[-0.02em] text-[#141413]">
                    {formatDecimal(analytics.avgPosition, 1)}º
                  </div>
                  <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                    Melhor {analytics.bestFinish?.position}º · Pior{" "}
                    {analytics.worstFinish?.position}º
                  </p>
                </div>
              </section>

              {/* Discipline & Consistency Strip */}
              <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
                <div className="px-4 py-3">
                  <span className="font-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    <span className="h-2.5 w-2 rounded-[1px] bg-[#EAB308]" />
                    Amarelos
                  </span>
                  <div className="font-mono tabular-nums mt-1 text-[18px] font-semibold text-[#141413]">
                    {analytics.matchesWithCardData > 0 ? analytics.yellowCards : "—"}
                  </div>
                  <p className="font-mono tabular-nums text-[10.5px] text-[#8A877F]">
                    {analytics.matchesWithCardData > 0
                      ? `${formatDecimal(analytics.avgYellowPerMatch, 2)} / jogo`
                      : "Sem súmula"}
                  </p>
                </div>

                <div className="px-4 py-3">
                  <span className="font-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    <span className="h-2.5 w-2 rounded-[1px] bg-[#DC2626]" />
                    Vermelhos
                  </span>
                  <div className="font-mono tabular-nums mt-1 text-[18px] font-semibold text-[#141413]">
                    {analytics.matchesWithCardData > 0 ? analytics.redCards : "—"}
                  </div>
                  <p className="font-mono tabular-nums text-[10.5px] text-[#8A877F]">
                    {analytics.matchesWithCardData > 0
                      ? `${formatDecimal(analytics.avgRedPerMatch, 2)} / jogo`
                      : "Sem súmula"}
                  </p>
                </div>

                <div className="px-4 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Sem sofrer gol
                  </span>
                  <div className="font-mono tabular-nums mt-1 text-[18px] font-semibold text-[#141413]">
                    {analytics.cleanSheets}
                  </div>
                  <p className="font-mono tabular-nums text-[10.5px] text-[#8A877F]">
                    {analytics.matches > 0
                      ? `${formatDecimal((analytics.cleanSheets / analytics.matches) * 100, 0)}% dos jogos`
                      : "—"}
                  </p>
                </div>

                <div className="px-4 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Seq. de vitórias
                  </span>
                  <div className="font-mono tabular-nums mt-1 text-[18px] font-semibold text-[#146C43]">
                    {analytics.longestWinStreak}
                  </div>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">seguidas numa edição</p>
                </div>

                <div className="col-span-2 px-4 py-3 sm:col-span-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                    Invencibilidade
                  </span>
                  <div className="font-mono tabular-nums mt-1 text-[18px] font-semibold text-[#141413]">
                    {analytics.longestUnbeatenStreak}
                  </div>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">jogos sem perder</p>
                </div>
              </section>

              {/* Club Highlights Row (4 crisp records) */}
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {bestSeasonByPoints && (
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({
                        year: bestSeasonByPoints.year,
                        round:
                          allSeasons.find((s) => s.year === bestSeasonByPoints.year)
                            ?.totalRounds ?? 38,
                      })
                    }
                    className="group cursor-pointer rounded-lg border border-[#E6E3DB] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                      Melhor campanha em pontos
                    </span>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="font-serif text-[22px] font-medium text-[#141413] group-hover:text-[#146C43]">
                        {bestSeasonByPoints.year} · {bestSeasonByPoints.position}º lugar
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                        {bestSeasonByPoints.points} pts
                      </span>
                    </div>
                    <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                      {bestSeasonByPoints.wins}V {bestSeasonByPoints.draws}E{" "}
                      {bestSeasonByPoints.losses}D · {formatDecimal(bestSeasonByPoints.efficiency, 0)}%
                    </p>
                  </button>
                )}

                {biggestWin && (
                  <div className="rounded-lg border border-[#E6E3DB] bg-white p-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                      Maior vitória na divisão
                    </span>
                    <div className="font-mono tabular-nums mt-1.5 text-[15px] font-semibold text-[#141413]">
                      {biggestWin.isHome ? (
                        <>
                          {team.shortName} {biggestWin.teamGoals} × {biggestWin.opponentGoals}{" "}
                          {TEAMS_BY_ID[biggestWin.opponentId]?.shortName}
                        </>
                      ) : (
                        <>
                          {TEAMS_BY_ID[biggestWin.opponentId]?.shortName}{" "}
                          {biggestWin.opponentGoals} × {biggestWin.teamGoals} {team.shortName}
                        </>
                      )}
                    </div>
                    <p className="font-mono mt-1.5 text-[11px] text-[#66645E]">
                      {biggestWin.year} · R{biggestWin.round} · {formatDateBR(biggestWin.date)}
                    </p>
                  </div>
                )}

                {topScoringSeason && (
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({
                        year: topScoringSeason.year,
                        round:
                          allSeasons.find((s) => s.year === topScoringSeason.year)
                            ?.totalRounds ?? 38,
                      })
                    }
                    className="group cursor-pointer rounded-lg border border-[#E6E3DB] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                      Temporada mais artilheira
                    </span>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="font-serif text-[22px] font-medium text-[#141413] group-hover:text-[#146C43]">
                        Edição {topScoringSeason.year}
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                        {topScoringSeason.goalsFor} gols
                      </span>
                    </div>
                    <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                      Média de{" "}
                      {formatDecimal(
                        topScoringSeason.played > 0
                          ? topScoringSeason.goalsFor / topScoringSeason.played
                          : 0,
                        2
                      )}{" "}
                      gols / jogo
                    </p>
                  </button>
                )}

                {bestDefenseSeason && (
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({
                        year: bestDefenseSeason.year,
                        round:
                          allSeasons.find((s) => s.year === bestDefenseSeason.year)
                            ?.totalRounds ?? 38,
                      })
                    }
                    className="group cursor-pointer rounded-lg border border-[#E6E3DB] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                      Temporada menos vazada
                    </span>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="font-serif text-[22px] font-medium text-[#141413] group-hover:text-[#146C43]">
                        Edição {bestDefenseSeason.year}
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                        {bestDefenseSeason.goalsAgainst} GC
                      </span>
                    </div>
                    <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                      Média de{" "}
                      {formatDecimal(
                        bestDefenseSeason.played > 0
                          ? bestDefenseSeason.goalsAgainst / bestDefenseSeason.played
                          : 0,
                        2
                      )}{" "}
                      sofridos / jogo
                    </p>
                  </button>
                )}
              </section>

              {/* Brasileirão Qualifications & Relegations */}
              <section className="rounded-lg border border-[#E6E3DB] bg-white px-5 py-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-[#8A877F]">
                    Classificações & Rebaixamentos · via Brasileirão{" "}
                    {competitionId === "serie-a" ? "Série A" : "Série B"}
                  </span>
                  <span className="font-mono text-[10px] text-[#9A978F]">
                    Clique no ano para abrir a tabela
                  </span>
                </div>

                <div className="divide-y divide-[#EFECE5] text-[12.5px]">
                  {competitionId === "serie-a" ? (
                    <>
                      <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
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
                          {renderYearChips(analytics.libertadoresViaLeagueYears, "green")}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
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
                          {renderYearChips(analytics.sulAmericanaViaLeagueYears, "neutral")}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-[3px] bg-[#146C43]" />
                        <span className="font-medium text-[#141413]">Acessos à Série A</span>
                        <span className="font-mono tabular-nums rounded-[4px] bg-[#146C43]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#146C43]">
                          {analytics.promotionYears.length}×
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {renderYearChips(analytics.promotionYears, "green")}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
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
                      {renderYearChips(analytics.relegationYears, "red")}
                    </div>
                  </div>
                </div>
              </section>

              {/* Trophy Cabinet */}
              <TrophyCabinet teamId={team.id} teamName={team.name} />
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: POR RODADA (1–38)                                     */}
          {/* ============================================================ */}
          {activeTab === "rounds" && (
            <motion.div
              key="tab-rounds"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-6"
            >
              <div className="space-y-4 rounded-xl border border-[#E6E3DB] bg-white p-5">
                <RoundSelector
                  round={selectedRound}
                  totalRounds={38}
                  onChange={setSelectedRound}
                  subtitle={`Amplitude de posição do ${team.shortName} em ${analytics.seasonsPlayed} temporadas`}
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

                {currentRoundExtreme && currentRoundExtreme.snapshots.length > 0 && (
                  <div className="grid grid-cols-2 divide-y divide-[#EFECE5] border-t border-[#EFECE5] pt-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                    <div className="pb-3 pr-4 sm:pb-0">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Melhor na R{selectedRound}
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#146C43]">
                        {currentRoundExtreme.bestPosition}º
                      </div>
                      <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                        {currentRoundExtreme.bestYears.join(", ")}
                      </p>
                    </div>

                    <div className="pb-3 pl-4 sm:px-4 sm:pb-0">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Pior na R{selectedRound}
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#B91C1C]">
                        {currentRoundExtreme.worstPosition}º
                      </div>
                      <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                        {currentRoundExtreme.worstYears.join(", ")}
                      </p>
                    </div>

                    <div className="pt-3 pr-4 sm:px-4 sm:pt-0">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Posição média
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#141413]">
                        {formatDecimal(currentRoundExtreme.avgPosition, 1)}º
                      </div>
                      <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                        em {currentRoundExtreme.snapshots.length} temporadas
                      </p>
                    </div>

                    <div className="pt-3 pl-4 sm:pl-4 sm:pt-0">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Média de pontos
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#141413]">
                        {formatDecimal(currentRoundExtreme.avgPoints, 1)}
                      </div>
                      <p className="font-mono tabular-nums mt-1 text-[11px] text-[#66645E]">
                        {currentRoundExtreme.bestPoints} máx · {currentRoundExtreme.worstPoints} mín
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {currentRoundExtreme && currentRoundExtreme.snapshots.length > 0 && (
                <>

                  {/* Editions at Round R */}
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
                              className="group grid grid-cols-[54px_52px_1fr_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#F7F6F2] sm:grid-cols-[60px_58px_1fr_115px_68px_92px]"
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
                                <span className="font-mono tabular-nums w-14 text-right text-[12.5px] font-semibold text-[#141413]">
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
                </>
              )}
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: TEMPORADAS & EVOLUÇÃO                                 */}
          {/* ============================================================ */}
          {activeTab === "seasons" && (
            <motion.div
              key="tab-seasons"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-7"
            >
              {/* Trajectory Comparator */}
              <section className="rounded-xl border border-[#E6E3DB] bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-[22px] font-medium tracking-[-0.015em] text-[#141413]">
                      Comparador de campanhas
                    </h2>
                    <p className="text-[12.5px] text-[#66645E]">
                      Selecione até 4 edições para sobrepor a evolução rodada a rodada.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#8A877F]">
                    {activeTrajectoryYears.length}/4 selecionadas
                  </span>
                </div>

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
                            : "border-[#E6E3DB] bg-[#FAF9F6] text-[#66645E] hover:border-[#141413] hover:text-[#141413]"
                        )}
                        style={active ? { backgroundColor: color } : undefined}
                      >
                        {s.year} ({s.position}º)
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-[#EFECE5] pt-4">
                  <ClubTrajectoryChart
                    seasons={analytics.seasonSummaries}
                    selectedYears={activeTrajectoryYears}
                    palette={TRAJECTORY_PALETTE}
                  />
                </div>
              </section>

              {/* Full Season-by-Season Table */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-serif text-[22px] font-medium tracking-[-0.015em] text-[#141413]">
                    Temporada a temporada
                  </h2>
                  <span className="font-mono text-[11px] text-[#8A877F]">
                    Clique em &quot;Ver&quot; para abrir o modal da tabela
                  </span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-[#E6E3DB] bg-white">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#66645E]">
                        {(
                          [
                            { f: "year", label: "Ano", align: "left", cls: "py-3 pl-5 pr-2" },
                            { f: "position", label: "Pos.", align: "right", cls: "px-2.5 py-3 text-right" },
                            { f: "points", label: "Pts", align: "right", cls: "px-2.5 py-3 text-right" },
                          ] as const
                        ).map((col) => (
                          <th key={col.f} className={col.cls}>
                            <button
                              type="button"
                              onClick={() => handleSeasonSort(col.f)}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#141413]",
                                seasonSort === col.f && "font-semibold text-[#146C43]"
                              )}
                            >
                              {col.label}
                              {seasonSort === col.f &&
                                (seasonSortAsc ? (
                                  <ArrowUp className="h-3 w-3" />
                                ) : (
                                  <ArrowDown className="h-3 w-3" />
                                ))}
                            </button>
                          </th>
                        ))}
                        <th className="px-2.5 py-3 text-right">J</th>
                        <th className="px-2.5 py-3 text-right">V</th>
                        <th className="px-2.5 py-3 text-right">E</th>
                        <th className="px-2.5 py-3 text-right">D</th>
                        {(
                          [
                            { f: "goalsFor", label: "GP" },
                            { f: "goalsAgainst", label: "GC" },
                            { f: "goalDiff", label: "SG" },
                            { f: "efficiency", label: "%" },
                          ] as const
                        ).map((col) => (
                          <th key={col.f} className="px-2.5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleSeasonSort(col.f)}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#141413]",
                                seasonSort === col.f && "font-semibold text-[#146C43]"
                              )}
                            >
                              {col.label}
                              {seasonSort === col.f &&
                                (seasonSortAsc ? (
                                  <ArrowUp className="h-3 w-3" />
                                ) : (
                                  <ArrowDown className="h-3 w-3" />
                                ))}
                            </button>
                          </th>
                        ))}
                        <th className="py-3 pl-2.5 pr-5 text-right">Tabela</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums divide-y divide-[#EFECE5] text-[13px]">
                      {sortedSeasonSummaries.map((s) => {
                        const sData = allSeasons.find((x) => x.year === s.year);
                        const finalR = sData?.totalRounds ?? 38;
                        const href = `/?divisao=${competitionId}&ano=${s.year}&rodada=${finalR}`;
                        return (
                          <tr key={s.year} className="transition-colors hover:bg-[#F7F6F2]">
                            <td className="py-3 pl-5 pr-2 font-semibold text-[#141413]">
                              {s.year}
                            </td>
                            <td className="px-2.5 py-3 text-right">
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
                            <td className="px-2.5 py-3 text-right font-semibold text-[#141413]">
                              {s.points}
                            </td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">{s.played}</td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">{s.wins}</td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">{s.draws}</td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">{s.losses}</td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">{s.goalsFor}</td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">
                              {s.goalsAgainst}
                            </td>
                            <td
                              className={cn(
                                "px-2.5 py-3 text-right font-medium",
                                s.goalDiff > 0
                                  ? "text-[#146C43]"
                                  : s.goalDiff < 0
                                  ? "text-[#B91C1C]"
                                  : "text-[#66645E]"
                              )}
                            >
                              {s.goalDiff > 0 ? `+${s.goalDiff}` : s.goalDiff}
                            </td>
                            <td className="px-2.5 py-3 text-right text-[#66645E]">
                              {formatDecimal(s.efficiency, 0)}%
                            </td>
                            <td className="py-3 pl-2.5 pr-5 text-right">
                              <a
                                href={href}
                                onClick={(e) => handleEditionClick(e, s.year, finalR)}
                                onAuxClick={(e) => {
                                  if (e.button === 1) {
                                    e.preventDefault();
                                    window.open(href, "_blank", "noopener,noreferrer");
                                  }
                                }}
                                className="font-sans inline-flex items-center gap-0.5 text-[12px] font-medium text-[#146C43] hover:underline"
                              >
                                Ver
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: CONFRONTO DIRETO                                      */}
          {/* ============================================================ */}
          {activeTab === "h2h" && (
            <motion.div
              key="tab-h2h"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-6"
            >
              {/* Opponent Picker + Quick Top Opponents */}
              <section className="rounded-xl border border-[#E6E3DB] bg-white p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-serif text-[22px] font-medium tracking-[-0.015em] text-[#141413]">
                      {team.shortName} vs {opponentTeam?.shortName ?? ""}
                    </h2>
                    <p className="text-[12.5px] text-[#66645E]">
                      Histórico na {competitionId === "serie-a" ? "Série A" : "Série B"} (
                      {fromYear}–{toYear})
                    </p>
                  </div>

                  <CustomSelect
                    options={opponentOptions}
                    value={opponentId}
                    onChange={setOpponentId}
                    ariaLabel="Selecionar adversário"
                    searchable
                    searchPlaceholder="Buscar adversário..."
                    align="right"
                    triggerClassName="min-w-[200px]"
                    menuClassName="w-[240px]"
                  />
                </div>

                {/* Quick Chips for Most-Played Opponents */}
                {topOpponents.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#EFECE5] pt-3.5">
                    <span className="font-mono mr-1 text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                      Mais enfrentados:
                    </span>
                    {topOpponents.map((op) => {
                      const opTeam = TEAMS_BY_ID[op.opponentId];
                      if (!opTeam) return null;
                      const active = opponentId === op.opponentId;
                      return (
                        <button
                          key={op.opponentId}
                          type="button"
                          onClick={() => setOpponentId(op.opponentId)}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors",
                            active
                              ? "border-[#141413] bg-[#141413] text-[#FAF9F6]"
                              : "border-[#E6E3DB] bg-[#FAF9F6] text-[#141413] hover:border-[#141413]"
                          )}
                        >
                          <ClubBadge team={opTeam} size="xs" />
                          <span>{opTeam.shortName}</span>
                          <span
                            className={cn(
                              "font-mono text-[10.5px]",
                              active ? "text-[#FAF9F6]/70" : "text-[#8A877F]"
                            )}
                          >
                            ({op.played})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {h2h.played === 0 ? (
                <div className="rounded-lg border border-[#E6E3DB] bg-white p-12 text-center text-[13.5px] text-[#8A877F]">
                  Sem confrontos entre {team.name} e {opponentTeam?.name} nesta divisão e período.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left: Summary & Splits */}
                  <div className="space-y-4 lg:col-span-5">
                    <div className="rounded-xl border border-[#E6E3DB] bg-white p-5 space-y-5">
                      {/* Crests + Scoreboard Summary */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <ClubBadge team={team} size="md" />
                          <span className="font-mono text-[13px] font-semibold text-[#141413]">
                            {team.code}
                          </span>
                        </div>
                        <div className="text-center">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            {h2h.played} jogos
                          </span>
                          <span className="font-mono tabular-nums text-[15px] font-semibold text-[#141413]">
                            {formatDecimal(h2h.efficiency, 0)}% aprov.
                          </span>
                        </div>
                        {opponentTeam && (
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[13px] font-semibold text-[#141413]">
                              {opponentTeam.code}
                            </span>
                            <ClubBadge team={opponentTeam} size="md" />
                          </div>
                        )}
                      </div>

                      {/* W / D / L Bar */}
                      <div>
                        <div className="font-mono tabular-nums flex items-center justify-between text-[13.5px] font-semibold">
                          <span className="text-[#146C43]">{h2h.wins} vitórias</span>
                          <span className="text-[#66645E]">{h2h.draws} empates</span>
                          <span className="text-[#B91C1C]">{h2h.losses} derrotas</span>
                        </div>
                        <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-xs bg-[#EFECE5]">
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
                          <span>
                            Gols: {h2h.goalsFor} – {h2h.goalsAgainst}
                          </span>
                          <span>
                            Saldo: {h2h.goalDiff > 0 ? `+${h2h.goalDiff}` : h2h.goalDiff}
                          </span>
                        </div>
                      </div>

                      {/* Home / Away Split */}
                      <div className="font-mono tabular-nums grid grid-cols-2 divide-x divide-[#E6E3DB] border-t border-[#E6E3DB] pt-4 text-[12.5px]">
                        <div className="pr-4">
                          <span className="block text-[10px] uppercase text-[#8A877F]">
                            Como mandante
                          </span>
                          <span className="mt-1 block font-semibold text-[#141413]">
                            {h2h.homeWins}V · {h2h.homeDraws}E · {h2h.homeLosses}D
                          </span>
                        </div>
                        <div className="pl-4">
                          <span className="block text-[10px] uppercase text-[#8A877F]">
                            Como visitante
                          </span>
                          <span className="mt-1 block font-semibold text-[#141413]">
                            {h2h.awayWins}V · {h2h.awayDraws}E · {h2h.awayLosses}D
                          </span>
                        </div>
                      </div>

                      {(h2hBiggestWin || h2hBiggestLoss) && (
                        <div className="grid grid-cols-1 gap-3 border-t border-[#EFECE5] pt-3.5 text-[12px] sm:grid-cols-2">
                          {h2hBiggestWin && (
                            <div>
                              <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                                Maior vitória
                              </span>
                              <span className="font-mono tabular-nums mt-1 block font-semibold text-[#146C43]">
                                {team.code} {h2hBiggestWin.teamGoals} × {h2hBiggestWin.opponentGoals}{" "}
                                {opponentTeam?.code} ({h2hBiggestWin.year})
                              </span>
                            </div>
                          )}
                          {h2hBiggestLoss && (
                            <div>
                              <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                                Maior derrota
                              </span>
                              <span className="font-mono tabular-nums mt-1 block font-semibold text-[#B91C1C]">
                                {team.code} {h2hBiggestLoss.teamGoals} ×{" "}
                                {h2hBiggestLoss.opponentGoals} {opponentTeam?.code} (
                                {h2hBiggestLoss.year})
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Full Scrollable Match History with Filters */}
                  <div className="rounded-xl border border-[#E6E3DB] bg-white lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#66645E]">
                        {filteredH2hMatches.length} de {h2h.matches.length} confrontos
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SegmentedControl
                          options={H2H_RESULT_FILTER}
                          value={h2hResultFilter}
                          onChange={setH2hResultFilter}
                          layoutId="h2h-res-filter"
                        />
                        <SegmentedControl
                          options={H2H_VENUE_FILTER}
                          value={h2hVenueFilter}
                          onChange={setH2hVenueFilter}
                          layoutId="h2h-ven-filter"
                        />
                      </div>
                    </div>

                    <div className="max-h-[420px] divide-y divide-[#EFECE5] overflow-y-auto px-5">
                      {filteredH2hMatches.length === 0 ? (
                        <div className="py-10 text-center text-[12.5px] text-[#8A877F]">
                          Nenhum confronto com esse filtro.
                        </div>
                      ) : (
                        filteredH2hMatches.map((m, i) => (
                          <div
                            key={`${m.year}-${m.round}-${i}`}
                            className="flex items-center justify-between py-2.5 text-[12.5px]"
                          >
                            <div className="font-mono flex items-center gap-2.5 text-[#66645E]">
                              <span className="font-semibold text-[#141413]">{m.year}</span>
                              <span className="text-[11px] text-[#8A877F]">
                                R{String(m.round).padStart(2, "0")} ·{" "}
                                {m.isHome ? "Casa" : "Fora"} · {formatDateBR(m.date)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono tabular-nums font-semibold text-[#141413]">
                                {team.code} {m.teamGoals} × {m.opponentGoals}{" "}
                                {opponentTeam?.code ?? ""}
                              </span>
                              <span
                                className={cn(
                                  "h-2 w-2 rounded-full",
                                  m.result === "W"
                                    ? "bg-[#146C43]"
                                    : m.result === "D"
                                    ? "bg-[#C7C3B8]"
                                    : "bg-[#B91C1C]"
                                )}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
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

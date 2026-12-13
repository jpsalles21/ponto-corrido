"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  ChevronRight,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Table2,
  Trophy,
} from "lucide-react";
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

type SeasonTableSort =
  | "year"
  | "position"
  | "points"
  | "goalsFor"
  | "goalsAgainst"
  | "goalDiff"
  | "efficiency";

const TRAJECTORY_PALETTE = ["#146C43", "#B47B00", "#2563EB", "#B91C1C"];

interface ClubDashboardProps {
  team: Team;
}

export function ClubDashboard({ team }: ClubDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const competitions = useMemo(() => getCompetitions(), []);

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

  const titlesInPeriod = useMemo(
    () => analytics.seasonSummaries.filter((s) => s.position === 1).length,
    [analytics.seasonSummaries]
  );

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

  const tabs = useMemo(
    () => [
      { id: "overview" as ClubTab, label: "Visão Geral", badge: null },
      { id: "rounds" as ClubTab, label: "Por Rodada", badge: "1–38" },
      {
        id: "seasons" as ClubTab,
        label: "Temporadas & Evolução",
        badge: String(analytics.seasonsPlayed),
      },
      { id: "h2h" as ClubTab, label: "Confronto Direto", badge: null },
    ],
    [analytics.seasonsPlayed]
  );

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

  const applyTrajectoryPreset = (preset: "bestWorst" | "recent3" | "clear") => {
    if (preset === "clear") {
      setCustomTrajectoryYears([]);
      return;
    }
    if (preset === "recent3") {
      setCustomTrajectoryYears(analytics.participatedYears.slice(-3));
      return;
    }
    const years: number[] = [];
    if (analytics.bestFinish?.years.length) {
      years.push(analytics.bestFinish.years[analytics.bestFinish.years.length - 1]);
    }
    if (analytics.worstFinish?.years.length) {
      const w = analytics.worstFinish.years[analytics.worstFinish.years.length - 1];
      if (!years.includes(w)) years.push(w);
    }
    setCustomTrajectoryYears(years);
  };

  const handleEditionClick = (
    e: React.MouseEvent<HTMLElement>,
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
      return <span className="font-mono text-[11.5px] text-[#9A978F]">Nenhuma edição</span>;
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
            "font-mono tabular-nums rounded-md border border-[#E6E3DB] bg-[#FAF9F6] px-2 py-0.5 text-[11.5px] font-medium text-[#141413] transition-all",
            hoverColor === "green" && "hover:border-[#146C43] hover:bg-[#146C43]/10 hover:text-[#146C43]",
            hoverColor === "neutral" && "hover:border-[#141413] hover:bg-[#F2F0EA]",
            hoverColor === "red" && "hover:border-[#B91C1C] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
          )}
        >
          {y}
        </a>
      );
    });
  };

  const winPct = analytics.matches > 0 ? (analytics.wins / analytics.matches) * 100 : 0;
  const drawPct = analytics.matches > 0 ? (analytics.draws / analytics.matches) * 100 : 0;
  const lossPct = analytics.matches > 0 ? (analytics.losses / analytics.matches) * 100 : 0;
  const cleanSheetPct =
    analytics.matches > 0 ? (analytics.cleanSheets / analytics.matches) * 100 : 0;

  const h2hHomeTotal = h2h.homeWins + h2h.homeDraws + h2h.homeLosses;
  const h2hAwayTotal = h2h.awayWins + h2h.awayDraws + h2h.awayLosses;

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
          triggerClassName="min-w-[190px]"
          menuClassName="w-[240px]"
        />
      </div>

      {/* Unified Editorial Club Hero + Refined Tabs + Integrated Filter Ribbon */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
        {/* Club identity hairline */}
        <div className="h-[3px] w-full" style={{ backgroundColor: team.color }} />

        <div className="px-5 pt-6 pb-0 sm:px-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <ClubBadge team={team} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-serif text-[32px] font-medium leading-none tracking-[-0.025em] text-[#141413] sm:text-[42px]">
                    {team.name}
                  </h1>
                  <StateFlag state={team.state} size="sm" />
                </div>

                <div className="font-mono tabular-nums mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#66645E]">
                  <span>
                    <strong className="text-[#141413]">{analytics.seasonsPlayed}</strong> de{" "}
                    {toYear - fromYear + 1} temporadas na{" "}
                    {competitionId === "serie-a" ? "Série A" : "Série B"}
                  </span>
                  {totalTrophies > 0 && (
                    <>
                      <span className="text-[#D4D0C5]">·</span>
                      <span className="inline-flex items-center gap-1 text-[#92400E]">
                        <Trophy className="h-3 w-3" />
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

          {/* Refined Navigation Tabs */}
          <nav
            aria-label="Seções do clube"
            className="mt-6 flex items-center gap-1 overflow-x-auto border-t border-[#EFECE5] pt-2"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-t-lg px-3.5 py-2.5 text-[13px] font-medium transition-colors",
                    active
                      ? "text-[#141413]"
                      : "text-[#66645E] hover:bg-[#F7F6F2] hover:text-[#141413]"
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={cn(
                        "font-mono tabular-nums rounded-full px-1.5 py-[1px] text-[10px] font-medium",
                        active
                          ? "bg-[#146C43]/10 text-[#146C43]"
                          : "bg-[#F2F0EA] text-[#8A877F]"
                      )}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="club-tab-underline"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[#141413]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Integrated Soft Filter Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE5] bg-[#F7F6F2] px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#8A877F]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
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
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-[#66645E] transition-colors hover:bg-white hover:text-[#141413]"
              >
                <RotateCcw className="h-3 w-3" />
                Limpar
              </button>
            )}
            <span className="font-mono tabular-nums rounded-md border border-[#E6E3DB] bg-white px-2 py-0.5 text-[11px] text-[#66645E]">
              {analytics.matches} jogos
            </span>
          </div>
        </div>
      </section>

      {/* Empty Division State */}
      {analytics.seasonsPlayed === 0 ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E6E3DB] bg-white p-12 text-center">
            <p className="font-serif text-[20px] text-[#141413]">
              Sem participações neste recorte
            </p>
            <p className="mt-1 text-[13.5px] text-[#66645E]">
              {team.name} não disputou a {competitionId === "serie-a" ? "Série A" : "Série B"}{" "}
              entre {fromYear} e {toYear}.
            </p>
            <button
              type="button"
              onClick={() => {
                setCompetitionId(competitionId === "serie-a" ? "serie-b" : "serie-a");
                resetFilters();
              }}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#2E2D2A]"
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
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              {/* Primary KPI Strip with subtle micro-visuals */}
              <section className="grid grid-cols-2 divide-y divide-[#EFECE5] overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white md:grid-cols-5 md:divide-x md:divide-y-0">
                <div className="flex flex-col justify-between p-5 sm:p-6">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8A877F]">
                    Pontos
                  </span>
                  <div className="font-serif tabular-nums mt-2 text-[38px] font-medium leading-none tracking-[-0.025em] text-[#141413]">
                    {analytics.points}
                  </div>
                  <p className="font-mono tabular-nums mt-2.5 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgPointsPerSeason, 1)} pts / temporada
                  </p>
                </div>

                <div className="flex flex-col justify-between p-5 sm:p-6">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8A877F]">
                    Aproveitamento
                  </span>
                  <div className="font-serif tabular-nums mt-2 text-[38px] font-medium leading-none tracking-[-0.025em] text-[#141413]">
                    {formatDecimal(analytics.efficiency, 1)}%
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                      <div className="bg-[#146C43]" style={{ width: `${winPct}%` }} />
                      <div className="bg-[#C7C3B8]" style={{ width: `${drawPct}%` }} />
                      <div className="bg-[#B91C1C]" style={{ width: `${lossPct}%` }} />
                    </div>
                    <p className="font-mono tabular-nums text-[10.5px] text-[#66645E]">
                      {analytics.wins}V · {analytics.draws}E · {analytics.losses}D
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between p-5 sm:p-6">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8A877F]">
                    Gols Pró
                  </span>
                  <div className="font-serif tabular-nums mt-2 text-[38px] font-medium leading-none tracking-[-0.025em] text-[#141413]">
                    {analytics.goalsFor}
                  </div>
                  <p className="font-mono tabular-nums mt-2.5 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgGoalsForPerSeason, 1)}/temp ·{" "}
                    {formatDecimal(analytics.avgGoalsForPerMatch, 2)}/j
                  </p>
                </div>

                <div className="flex flex-col justify-between p-5 sm:p-6">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8A877F]">
                    Gols Contra & Saldo
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-serif tabular-nums text-[38px] font-medium leading-none tracking-[-0.025em] text-[#141413]">
                      {analytics.goalsAgainst}
                    </span>
                    <span
                      className={cn(
                        "font-mono tabular-nums rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold",
                        analytics.goalDiff > 0
                          ? "bg-[#146C43]/10 text-[#146C43]"
                          : analytics.goalDiff < 0
                          ? "bg-[#FEE2E2] text-[#B91C1C]"
                          : "bg-[#F2F0EA] text-[#66645E]"
                      )}
                    >
                      {analytics.goalDiff > 0 ? `+${analytics.goalDiff}` : analytics.goalDiff}
                    </span>
                  </div>
                  <p className="font-mono tabular-nums mt-2.5 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgGoalsAgainstPerMatch, 2)} sofridos / jogo
                  </p>
                </div>

                <div className="col-span-2 flex flex-col justify-between p-5 sm:p-6 md:col-span-1">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8A877F]">
                    Posição Média
                  </span>
                  <div className="font-serif tabular-nums mt-2 text-[38px] font-medium leading-none tracking-[-0.025em] text-[#141413]">
                    {formatDecimal(analytics.avgPosition, 1)}º
                  </div>
                  <p className="font-mono tabular-nums mt-2.5 text-[11px] text-[#66645E]">
                    Melhor <strong className="text-[#146C43]">{analytics.bestFinish?.position}º</strong>{" "}
                    · Pior <strong className="text-[#B91C1C]">{analytics.worstFinish?.position}º</strong>
                  </p>
                </div>
              </section>

              {/* Editorial 2-Column Dossier: Records Ledger + Discipline & Consistency */}
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left 7 cols: Marcas & Recordes do Clube */}
                <div className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-3">
                    <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#66645E]">
                      Marcas históricas na divisão
                    </span>
                    <span className="font-mono text-[10px] text-[#8A877F]">
                      Clique para abrir a tabela
                    </span>
                  </div>

                  <div className="divide-y divide-[#EFECE5]">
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
                        className="group flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F6]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            Melhor campanha em pontos
                          </span>
                          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                            <span className="font-serif text-[20px] font-medium text-[#141413] transition-colors group-hover:text-[#146C43]">
                              Edição {bestSeasonByPoints.year}
                            </span>
                            <span className="font-mono text-[11.5px] text-[#66645E]">
                              {bestSeasonByPoints.position}º lugar · {bestSeasonByPoints.wins}V{" "}
                              {bestSeasonByPoints.draws}E {bestSeasonByPoints.losses}D
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-right">
                            <span className="font-mono tabular-nums block text-[15px] font-semibold text-[#141413]">
                              {bestSeasonByPoints.points} pts
                            </span>
                            <span className="font-mono tabular-nums text-[10.5px] text-[#8A877F]">
                              {formatDecimal(bestSeasonByPoints.efficiency, 0)}% aprov.
                            </span>
                          </div>
                          <ChevronRight className="h-4 w-4 text-[#C7C3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                        </div>
                      </button>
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
                        className="group flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F6]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            Temporada mais artilheira
                          </span>
                          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                            <span className="font-serif text-[20px] font-medium text-[#141413] transition-colors group-hover:text-[#146C43]">
                              Edição {topScoringSeason.year}
                            </span>
                            <span className="font-mono tabular-nums text-[11.5px] text-[#66645E]">
                              {formatDecimal(
                                topScoringSeason.played > 0
                                  ? topScoringSeason.goalsFor / topScoringSeason.played
                                  : 0,
                                2
                              )}{" "}
                              gols / jogo
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono tabular-nums rounded-md bg-[#146C43]/10 px-2.5 py-1 text-[13px] font-semibold text-[#146C43]">
                            {topScoringSeason.goalsFor} gols
                          </span>
                          <ChevronRight className="h-4 w-4 text-[#C7C3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                        </div>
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
                        className="group flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F6]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            Temporada menos vazada
                          </span>
                          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                            <span className="font-serif text-[20px] font-medium text-[#141413] transition-colors group-hover:text-[#146C43]">
                              Edição {bestDefenseSeason.year}
                            </span>
                            <span className="font-mono tabular-nums text-[11.5px] text-[#66645E]">
                              {formatDecimal(
                                bestDefenseSeason.played > 0
                                  ? bestDefenseSeason.goalsAgainst / bestDefenseSeason.played
                                  : 0,
                                2
                              )}{" "}
                              sofridos / jogo
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono tabular-nums rounded-md bg-[#146C43]/10 px-2.5 py-1 text-[13px] font-semibold text-[#146C43]">
                            {bestDefenseSeason.goalsAgainst} GC
                          </span>
                          <ChevronRight className="h-4 w-4 text-[#C7C3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                        </div>
                      </button>
                    )}

                    {biggestWin && (
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({
                            year: biggestWin.year,
                            round: biggestWin.round,
                          })
                        }
                        className="group flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F6]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            Maior vitória na divisão
                          </span>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <ClubBadge team={team} size="xs" />
                            <span className="font-mono tabular-nums text-[14px] font-semibold text-[#141413]">
                              {biggestWin.isHome ? (
                                <>
                                  {team.shortName} {biggestWin.teamGoals} ×{" "}
                                  {biggestWin.opponentGoals}{" "}
                                  {TEAMS_BY_ID[biggestWin.opponentId]?.shortName}
                                </>
                              ) : (
                                <>
                                  {TEAMS_BY_ID[biggestWin.opponentId]?.shortName}{" "}
                                  {biggestWin.opponentGoals} × {biggestWin.teamGoals}{" "}
                                  {team.shortName}
                                </>
                              )}
                            </span>
                            {TEAMS_BY_ID[biggestWin.opponentId] && (
                              <ClubBadge team={TEAMS_BY_ID[biggestWin.opponentId]} size="xs" />
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-[11px] text-[#8A877F]">
                            {biggestWin.year} · R{biggestWin.round}
                          </span>
                          <ChevronRight className="h-4 w-4 text-[#C7C3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                        </div>
                      </button>
                    )}
                  </div>
                </div>

                {/* Right 5 cols: Consistência & Disciplina */}
                <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white lg:col-span-5">
                  <div className="flex items-center justify-between border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-3">
                    <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#66645E]">
                      Consistência & Disciplina
                    </span>
                    <Shield className="h-3.5 w-3.5 text-[#8A877F]" />
                  </div>

                  <div className="flex flex-1 flex-col justify-between divide-y divide-[#EFECE5]">
                    {/* Clean Sheets */}
                    <div className="p-5">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#8A877F]">
                          Jogos sem sofrer gol
                        </span>
                        <span className="font-mono tabular-nums text-[12px] font-semibold text-[#146C43]">
                          {formatDecimal(cleanSheetPct, 1)}% dos jogos
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="font-serif tabular-nums text-[30px] font-medium leading-none text-[#141413]">
                          {analytics.cleanSheets}
                        </span>
                        <span className="font-mono text-[11px] text-[#8A877F]">
                          em {analytics.matches} partidas
                        </span>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                        <div
                          className="h-full rounded-full bg-[#146C43]"
                          style={{ width: `${Math.min(100, cleanSheetPct)}%` }}
                        />
                      </div>
                    </div>

                    {/* Streaks */}
                    <div className="grid grid-cols-2 divide-x divide-[#EFECE5]">
                      <div className="p-5">
                        <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                          Seq. de vitórias
                        </span>
                        <div className="font-serif tabular-nums mt-1.5 text-[30px] font-medium leading-none text-[#146C43]">
                          {analytics.longestWinStreak}
                        </div>
                        <p className="font-mono mt-1.5 text-[10.5px] text-[#8A877F]">
                          seguidas numa edição
                        </p>
                      </div>
                      <div className="p-5">
                        <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                          Invencibilidade
                        </span>
                        <div className="font-serif tabular-nums mt-1.5 text-[30px] font-medium leading-none text-[#141413]">
                          {analytics.longestUnbeatenStreak}
                        </div>
                        <p className="font-mono mt-1.5 text-[10.5px] text-[#8A877F]">
                          jogos sem perder
                        </p>
                      </div>
                    </div>

                    {/* Cards */}
                    <div className="grid grid-cols-2 divide-x divide-[#EFECE5]">
                      <div className="p-5">
                        <span className="font-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                          <span className="h-3 w-2 rounded-[1.5px] bg-[#EAB308]" />
                          Amarelos
                        </span>
                        <div className="font-mono tabular-nums mt-1.5 text-[22px] font-semibold leading-none text-[#141413]">
                          {analytics.matchesWithCardData > 0 ? analytics.yellowCards : "—"}
                        </div>
                        <p className="font-mono tabular-nums mt-1.5 text-[10.5px] text-[#8A877F]">
                          {analytics.matchesWithCardData > 0
                            ? `${formatDecimal(analytics.avgYellowPerMatch, 2)} / jogo`
                            : "Sem súmula"}
                        </p>
                      </div>
                      <div className="p-5">
                        <span className="font-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                          <span className="h-3 w-2 rounded-[1.5px] bg-[#DC2626]" />
                          Vermelhos
                        </span>
                        <div className="font-mono tabular-nums mt-1.5 text-[22px] font-semibold leading-none text-[#141413]">
                          {analytics.matchesWithCardData > 0 ? analytics.redCards : "—"}
                        </div>
                        <p className="font-mono tabular-nums mt-1.5 text-[10.5px] text-[#8A877F]">
                          {analytics.matchesWithCardData > 0
                            ? `${formatDecimal(analytics.avgRedPerMatch, 2)} / jogo`
                            : "Sem súmula"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Brasileirão Qualifications & Relegations Ledger */}
              <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-3">
                  <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#66645E]">
                    Classificações & Rebaixamentos · via Brasileirão{" "}
                    {competitionId === "serie-a" ? "Série A" : "Série B"}
                  </span>
                  <span className="font-mono text-[10px] text-[#8A877F]">
                    Clique no ano para abrir a tabela final
                  </span>
                </div>

                <div className="divide-y divide-[#EFECE5] px-5 text-[13px]">
                  {competitionId === "serie-a" ? (
                    <>
                      <div className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="h-3.5 w-[3px] rounded-full bg-[#146C43]" />
                          <span className="font-medium text-[#141413]">
                            Libertadores{" "}
                            <span className="font-normal text-[#8A877F]">(via Brasileirão)</span>
                          </span>
                          <span className="font-mono tabular-nums rounded-md bg-[#146C43]/10 px-2 py-0.5 text-[11px] font-semibold text-[#146C43]">
                            {analytics.libertadoresViaLeagueYears.length}×
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {renderYearChips(analytics.libertadoresViaLeagueYears, "green")}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="h-3.5 w-[3px] rounded-full bg-[#2B6CB0]" />
                          <span className="font-medium text-[#141413]">
                            Sul-Americana{" "}
                            <span className="font-normal text-[#8A877F]">(via Brasileirão)</span>
                          </span>
                          <span className="font-mono tabular-nums rounded-md bg-[#F2F0EA] px-2 py-0.5 text-[11px] font-semibold text-[#141413]">
                            {analytics.sulAmericanaViaLeagueYears.length}×
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {renderYearChips(analytics.sulAmericanaViaLeagueYears, "neutral")}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="h-3.5 w-[3px] rounded-full bg-[#146C43]" />
                        <span className="font-medium text-[#141413]">Acessos à Série A</span>
                        <span className="font-mono tabular-nums rounded-md bg-[#146C43]/10 px-2 py-0.5 text-[11px] font-semibold text-[#146C43]">
                          {analytics.promotionYears.length}×
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {renderYearChips(analytics.promotionYears, "green")}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="h-3.5 w-[3px] rounded-full bg-[#B91C1C]" />
                      <span className="font-medium text-[#141413]">
                        {competitionId === "serie-a"
                          ? "Rebaixamentos à Série B (Z4)"
                          : "Rebaixamentos à Série C (Z4)"}
                      </span>
                      <span className="font-mono tabular-nums rounded-md bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-semibold text-[#991B1B]">
                        {analytics.relegationYears.length}×
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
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
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              {/* Chart Card + Tinted Editorial Round Summary Footer */}
              <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                <div className="space-y-4 p-5 sm:p-6">
                  <RoundSelector
                    round={selectedRound}
                    totalRounds={38}
                    onChange={setSelectedRound}
                    subtitle={`Amplitude histórica de posição do ${team.shortName} em ${analytics.seasonsPlayed} temporadas`}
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

                  <div className="border-t border-[#EFECE5] pt-4">
                    <ClubRoundChart
                      roundExtremes={analytics.roundExtremes}
                      selectedRound={selectedRound}
                      onSelectRound={setSelectedRound}
                      accentColor={team.color}
                    />
                  </div>
                </div>

                {currentRoundExtreme && currentRoundExtreme.snapshots.length > 0 && (
                  <div className="grid grid-cols-2 divide-y divide-[#E6E3DB] border-t border-[#E6E3DB] bg-[#F7F6F2] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                    <div className="px-5 py-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                        Melhor na R{selectedRound}
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[30px] font-medium leading-none text-[#146C43]">
                        {currentRoundExtreme.bestPosition}º
                      </div>
                      <p className="font-mono tabular-nums mt-1.5 truncate text-[11px] text-[#66645E]">
                        {currentRoundExtreme.bestYears.join(", ")}
                      </p>
                    </div>

                    <div className="px-5 py-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                        Pior na R{selectedRound}
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[30px] font-medium leading-none text-[#B91C1C]">
                        {currentRoundExtreme.worstPosition}º
                      </div>
                      <p className="font-mono tabular-nums mt-1.5 truncate text-[11px] text-[#66645E]">
                        {currentRoundExtreme.worstYears.join(", ")}
                      </p>
                    </div>

                    <div className="px-5 py-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                        Posição média
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[30px] font-medium leading-none text-[#141413]">
                        {formatDecimal(currentRoundExtreme.avgPosition, 1)}º
                      </div>
                      <p className="font-mono tabular-nums mt-1.5 text-[11px] text-[#66645E]">
                        em {currentRoundExtreme.snapshots.length} temporadas
                      </p>
                    </div>

                    <div className="px-5 py-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                        Média de pontos
                      </span>
                      <div className="font-serif tabular-nums mt-1 text-[30px] font-medium leading-none text-[#141413]">
                        {formatDecimal(currentRoundExtreme.avgPoints, 1)}
                      </div>
                      <p className="font-mono tabular-nums mt-1.5 text-[11px] text-[#66645E]">
                        {currentRoundExtreme.bestPoints} máx · {currentRoundExtreme.worstPoints} mín
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Editions at Round R */}
              {currentRoundExtreme && currentRoundExtreme.snapshots.length > 0 && (
                <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE5] px-5 py-4">
                    <div>
                      <h3 className="font-serif text-[20px] font-medium leading-tight text-[#141413]">
                        Todas as edições na {selectedRound}ª rodada
                      </h3>
                      <p className="mt-0.5 text-[11.5px] text-[#8A877F]">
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

                  {/* Subtle Column Labels */}
                  <div className="font-mono hidden grid-cols-[64px_62px_1fr_115px_72px_96px] items-center gap-3 border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-2 text-[10px] uppercase tracking-[0.07em] text-[#8A877F] sm:grid">
                    <span>Ano</span>
                    <span>Pos.</span>
                    <span>Pontuação acumulada</span>
                    <span className="text-right">Campanha</span>
                    <span className="text-right">Saldo</span>
                    <span className="text-right">Tabela</span>
                  </div>

                  <div className="divide-y divide-[#EFECE5]">
                    {sortedSnapshots.map((snap) => {
                      const pct = (snap.points / maxPointsAtRound) * 100;
                      const href = `/?divisao=${competitionId}&ano=${snap.year}&rodada=${selectedRound}`;
                      const isLeader = snap.position === 1;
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
                          className="group relative grid grid-cols-[56px_54px_1fr_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-[#FAF9F6] sm:grid-cols-[64px_62px_1fr_115px_72px_96px]"
                        >
                          {/* Subtle left zone hairline */}
                          <span
                            className={cn(
                              "absolute bottom-1.5 left-0 top-1.5 w-[2.5px] rounded-r-full",
                              isLeader
                                ? "bg-[#D97706]"
                                : isTop4
                                ? "bg-[#146C43]"
                                : isBottom4
                                ? "bg-[#B91C1C]"
                                : "bg-transparent"
                            )}
                          />

                          <span className="font-mono tabular-nums text-[13.5px] font-semibold text-[#141413] transition-colors group-hover:text-[#146C43]">
                            {snap.year}
                          </span>

                          <span
                            className={cn(
                              "font-mono tabular-nums inline-flex w-10 items-center justify-center rounded-md py-0.5 text-[12px] font-semibold",
                              isLeader
                                ? "bg-[#FEF3C7] text-[#92400E]"
                                : isTop4
                                ? "bg-[#146C43]/10 text-[#146C43]"
                                : isBottom4
                                ? "bg-[#FEE2E2] text-[#B91C1C]"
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
                                  isLeader
                                    ? "bg-[#D97706]"
                                    : isTop4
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
                            {snap.goalDiff > 0 ? `+${snap.goalDiff}` : snap.goalDiff}
                          </span>

                          <span className="hidden items-center justify-end gap-1 text-[11.5px] font-medium text-[#8A877F] transition-colors group-hover:text-[#146C43] sm:inline-flex">
                            <Table2 className="h-3.5 w-3.5" />
                            Abrir
                            <ArrowUpRight className="h-3 w-3 opacity-60" />
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: TEMPORADAS & EVOLUÇÃO                                 */}
          {/* ============================================================ */}
          {activeTab === "seasons" && (
            <motion.div
              key="tab-seasons"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              {/* Compact Era Summary Strip */}
              <section className="grid grid-cols-2 divide-y divide-[#EFECE5] overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="px-5 py-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Participações
                  </span>
                  <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#141413]">
                    {analytics.seasonsPlayed}
                  </div>
                  <p className="font-mono mt-1.5 text-[11px] text-[#66645E]">
                    {titlesInPeriod > 0
                      ? `${titlesInPeriod} ${titlesInPeriod === 1 ? "título" : "títulos"} no período`
                      : `de ${toYear - fromYear + 1} edições`}
                  </p>
                </div>

                <div className="px-5 py-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Média por temporada
                  </span>
                  <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#141413]">
                    {formatDecimal(analytics.avgPointsPerSeason, 1)}{" "}
                    <span className="font-mono text-[12px] font-normal text-[#8A877F]">pts</span>
                  </div>
                  <p className="font-mono tabular-nums mt-1.5 text-[11px] text-[#66645E]">
                    {formatDecimal(analytics.avgPosition, 1)}º lugar médio
                  </p>
                </div>

                <div className="px-5 py-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Melhor edição
                  </span>
                  <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#146C43]">
                    {analytics.bestFinish?.position}º
                  </div>
                  <p className="font-mono tabular-nums mt-1.5 truncate text-[11px] text-[#66645E]">
                    {analytics.bestFinish?.years.join(", ")}
                  </p>
                </div>

                <div className="px-5 py-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Pior edição
                  </span>
                  <div className="font-serif tabular-nums mt-1 text-[28px] font-medium leading-none text-[#B91C1C]">
                    {analytics.worstFinish?.position}º
                  </div>
                  <p className="font-mono tabular-nums mt-1.5 truncate text-[11px] text-[#66645E]">
                    {analytics.worstFinish?.years.join(", ")}
                  </p>
                </div>
              </section>

              {/* Campaign Comparator */}
              <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE5] px-5 py-4 sm:px-6">
                  <div>
                    <h2 className="font-serif text-[21px] font-medium leading-tight tracking-[-0.015em] text-[#141413]">
                      Comparador de campanhas
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#66645E]">
                      Sobreponha até 4 temporadas para comparar a trajetória rodada a rodada.
                    </p>
                  </div>

                  {/* Quick Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyTrajectoryPreset("bestWorst")}
                      className="cursor-pointer rounded-md border border-[#E6E3DB] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#66645E] transition-colors hover:border-[#141413] hover:text-[#141413]"
                    >
                      Melhor vs Pior
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTrajectoryPreset("recent3")}
                      className="cursor-pointer rounded-md border border-[#E6E3DB] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#66645E] transition-colors hover:border-[#141413] hover:text-[#141413]"
                    >
                      Últimas 3
                    </button>
                    <span className="font-mono tabular-nums ml-1 text-[11px] text-[#8A877F]">
                      {activeTrajectoryYears.length}/4
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap gap-1.5">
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
                            "font-mono tabular-nums inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-all",
                            active
                              ? "border-[#141413] bg-white text-[#141413] shadow-[0_1px_2px_rgba(20,20,19,0.06)]"
                              : "border-[#E6E3DB] bg-[#FAF9F6] text-[#66645E] hover:border-[#141413]/40 hover:text-[#141413]"
                          )}
                          style={active ? { borderColor: color } : undefined}
                        >
                          {active && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                          )}
                          <span>{s.year}</span>
                          <span className="text-[10.5px] text-[#8A877F]">{s.position}º</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 border-t border-[#EFECE5] pt-5">
                    <ClubTrajectoryChart
                      seasons={analytics.seasonSummaries}
                      selectedYears={activeTrajectoryYears}
                      palette={TRAJECTORY_PALETTE}
                    />
                  </div>
                </div>
              </section>

              {/* Full Season-by-Season Table */}
              <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EFECE5] px-5 py-4 sm:px-6">
                  <div>
                    <h2 className="font-serif text-[21px] font-medium leading-tight tracking-[-0.015em] text-[#141413]">
                      Temporada a temporada
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#8A877F]">
                      Clique em qualquer linha para abrir a classificação final · cabeçalhos são
                      ordenáveis
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#66645E] sm:text-[10.5px] sm:tracking-[0.06em]">
                        {(
                          [
                            { f: "year", label: "Ano", cls: "py-2.5 pl-3.5 pr-1.5 sm:py-3 sm:pl-5 sm:pr-2" },
                            { f: "position", label: "Pos.", cls: "px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3" },
                            { f: "points", label: "Pts", cls: "px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3" },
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
                        <th className="hidden px-2.5 py-3 text-right sm:table-cell">J</th>
                        <th className="px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3">V</th>
                        <th className="hidden px-2.5 py-3 text-right sm:table-cell">E</th>
                        <th className="hidden px-2.5 py-3 text-right sm:table-cell">D</th>
                        {(
                          [
                            { f: "goalsFor", label: "GP", cls: "hidden px-2.5 py-3 text-right md:table-cell" },
                            { f: "goalsAgainst", label: "GC", cls: "hidden px-2.5 py-3 text-right md:table-cell" },
                            { f: "goalDiff", label: "SG", cls: "px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3" },
                            { f: "efficiency", label: "%", cls: "px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3" },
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
                        <th className="py-2.5 pl-1.5 pr-3.5 text-right sm:py-3 sm:pl-2.5 sm:pr-5">
                          <span className="hidden sm:inline">Tabela</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums divide-y divide-[#EFECE5] text-[12px] sm:text-[13px]">
                      {sortedSeasonSummaries.map((s) => {
                        const sData = allSeasons.find((x) => x.year === s.year);
                        const finalR = sData?.totalRounds ?? 38;
                        const href = `/?divisao=${competitionId}&ano=${s.year}&rodada=${finalR}`;
                        const isChamp = s.position === 1;
                        const isTop4 = s.position <= 4;
                        const isZ4 = s.position >= 17;

                        return (
                          <tr
                            key={s.year}
                            onClick={(e) => handleEditionClick(e, s.year, finalR)}
                            className="group cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                          >
                            <td className="relative py-2.5 pl-3.5 pr-1.5 font-semibold text-[#141413] group-hover:text-[#146C43] sm:py-3 sm:pl-5 sm:pr-2">
                              <span
                                className={cn(
                                  "absolute bottom-1.5 left-0 top-1.5 w-[2.5px] rounded-r-full",
                                  isChamp
                                    ? "bg-[#D97706]"
                                    : isTop4
                                    ? "bg-[#146C43]"
                                    : isZ4
                                    ? "bg-[#B91C1C]"
                                    : "bg-transparent"
                                )}
                              />
                              {s.year}
                            </td>
                            <td className="px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3">
                              <span
                                className={cn(
                                  "inline-flex min-w-[30px] items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold sm:min-w-[34px] sm:text-[11.5px]",
                                  isChamp
                                    ? "bg-[#FEF3C7] text-[#92400E]"
                                    : isTop4
                                    ? "bg-[#146C43]/10 text-[#146C43]"
                                    : isZ4
                                    ? "bg-[#FEE2E2] text-[#B91C1C]"
                                    : "bg-[#F2F0EA] text-[#141413]"
                                )}
                              >
                                {s.position}º
                              </span>
                            </td>
                            <td className="px-1.5 py-2.5 text-right font-semibold text-[#141413] sm:px-2.5 sm:py-3">
                              {s.points}
                            </td>
                            <td className="hidden px-2.5 py-3 text-right text-[#66645E] sm:table-cell">{s.played}</td>
                            <td className="px-1.5 py-2.5 text-right text-[#66645E] sm:px-2.5 sm:py-3">{s.wins}</td>
                            <td className="hidden px-2.5 py-3 text-right text-[#66645E] sm:table-cell">{s.draws}</td>
                            <td className="hidden px-2.5 py-3 text-right text-[#66645E] sm:table-cell">{s.losses}</td>
                            <td className="hidden px-2.5 py-3 text-right text-[#66645E] md:table-cell">{s.goalsFor}</td>
                            <td className="hidden px-2.5 py-3 text-right text-[#66645E] md:table-cell">
                              {s.goalsAgainst}
                            </td>
                            <td
                              className={cn(
                                "px-1.5 py-2.5 text-right font-medium sm:px-2.5 sm:py-3",
                                s.goalDiff > 0
                                  ? "text-[#146C43]"
                                  : s.goalDiff < 0
                                  ? "text-[#B91C1C]"
                                  : "text-[#66645E]"
                              )}
                            >
                              {s.goalDiff > 0 ? `+${s.goalDiff}` : s.goalDiff}
                            </td>
                            <td className="px-1.5 py-2.5 text-right sm:px-2.5 sm:py-3">
                              <div className="inline-flex items-center gap-2">
                                <span className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-[#EFECE5] md:inline-block">
                                  <span
                                    className={cn(
                                      "block h-full rounded-full",
                                      s.efficiency >= 55
                                        ? "bg-[#146C43]"
                                        : s.efficiency < 38
                                        ? "bg-[#B91C1C]"
                                        : "bg-[#141413]/65"
                                    )}
                                    style={{ width: `${Math.min(100, s.efficiency)}%` }}
                                  />
                                </span>
                                <span className="text-[#66645E]">
                                  {formatDecimal(s.efficiency, 0)}%
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 pl-1.5 pr-3.5 text-right sm:py-3 sm:pl-2.5 sm:pr-5">
                              <a
                                href={href}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditionClick(e, s.year, finalR);
                                }}
                                onAuxClick={(e) => {
                                  if (e.button === 1) {
                                    e.preventDefault();
                                    window.open(href, "_blank", "noopener,noreferrer");
                                  }
                                }}
                                className="font-sans inline-flex items-center gap-0.5 text-[12px] font-medium text-[#146C43] opacity-80 transition-opacity group-hover:opacity-100 hover:underline"
                              >
                                <span className="hidden sm:inline">Ver</span>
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
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              {/* Rival Selector + Quick Chips */}
              <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex items-center gap-3.5">
                    <div className="flex items-center -space-x-2">
                      <ClubBadge team={team} size="md" />
                      {opponentTeam && <ClubBadge team={opponentTeam} size="md" />}
                    </div>
                    <div>
                      <h2 className="font-serif text-[23px] font-medium leading-tight tracking-[-0.015em] text-[#141413]">
                        {team.shortName} vs {opponentTeam?.shortName ?? ""}
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[#66645E]">
                        Retrospecto na {competitionId === "serie-a" ? "Série A" : "Série B"} (
                        {fromYear}–{toYear})
                      </p>
                    </div>
                  </div>

                  <CustomSelect
                    options={opponentOptions}
                    value={opponentId}
                    onChange={setOpponentId}
                    ariaLabel="Selecionar adversário"
                    searchable
                    searchPlaceholder="Buscar adversário..."
                    align="right"
                    triggerClassName="min-w-[205px]"
                    menuClassName="w-[240px]"
                  />
                </div>

                {/* Most-Played Opponents Strip */}
                {topOpponents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EFECE5] bg-[#F7F6F2] px-5 py-3 sm:px-6">
                    <span className="font-mono mr-1.5 text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                      Mais enfrentados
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
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-all",
                            active
                              ? "border-[#141413] bg-[#141413] text-[#FAF9F6]"
                              : "border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413]/40"
                          )}
                        >
                          <ClubBadge team={opTeam} size="xs" />
                          <span>{opTeam.shortName}</span>
                          <span
                            className={cn(
                              "font-mono tabular-nums text-[10.5px]",
                              active ? "text-[#FAF9F6]/70" : "text-[#8A877F]"
                            )}
                          >
                            {op.played}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {h2h.played === 0 ? (
                <div className="rounded-2xl border border-[#E6E3DB] bg-white p-12 text-center text-[13.5px] text-[#8A877F]">
                  Sem confrontos entre {team.name} e {opponentTeam?.name} nesta divisão e período.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left: Editorial Scoreboard Summary */}
                  <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
                      {/* Header Scoreboard */}
                      <div className="p-5 sm:p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <ClubBadge team={team} size="md" />
                            <div>
                              <span className="font-mono block text-[13px] font-semibold text-[#141413]">
                                {team.code}
                              </span>
                              <span className="text-[11px] text-[#8A877F]">{team.shortName}</span>
                            </div>
                          </div>

                          <div className="text-center">
                            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                              {h2h.played} {h2h.played === 1 ? "jogo" : "jogos"}
                            </span>
                            <span className="font-mono tabular-nums rounded-md bg-[#F2F0EA] px-2 py-0.5 text-[12px] font-semibold text-[#141413]">
                              {formatDecimal(h2h.efficiency, 0)}% aprov.
                            </span>
                          </div>

                          {opponentTeam && (
                            <div className="flex items-center gap-2.5 text-right">
                              <div>
                                <span className="font-mono block text-[13px] font-semibold text-[#141413]">
                                  {opponentTeam.code}
                                </span>
                                <span className="text-[11px] text-[#8A877F]">
                                  {opponentTeam.shortName}
                                </span>
                              </div>
                              <ClubBadge team={opponentTeam} size="md" />
                            </div>
                          )}
                        </div>

                        {/* Big Serif W / D / L Counters */}
                        <div className="mt-6 grid grid-cols-3 text-center">
                          <div>
                            <div className="font-serif tabular-nums text-[36px] font-medium leading-none text-[#146C43]">
                              {h2h.wins}
                            </div>
                            <span className="font-mono mt-1.5 block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                              Vitórias
                            </span>
                          </div>
                          <div className="border-x border-[#EFECE5]">
                            <div className="font-serif tabular-nums text-[36px] font-medium leading-none text-[#66645E]">
                              {h2h.draws}
                            </div>
                            <span className="font-mono mt-1.5 block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                              Empates
                            </span>
                          </div>
                          <div>
                            <div className="font-serif tabular-nums text-[36px] font-medium leading-none text-[#B91C1C]">
                              {h2h.losses}
                            </div>
                            <span className="font-mono mt-1.5 block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                              Derrotas
                            </span>
                          </div>
                        </div>

                        {/* Proportional Bar */}
                        <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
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

                        <div className="font-mono tabular-nums mt-2.5 flex items-center justify-between text-[11.5px] text-[#66645E]">
                          <span>
                            Gols: <strong className="text-[#141413]">{h2h.goalsFor}</strong> –{" "}
                            <strong className="text-[#141413]">{h2h.goalsAgainst}</strong>
                          </span>
                          <span>
                            Saldo:{" "}
                            <strong
                              className={cn(
                                h2h.goalDiff > 0
                                  ? "text-[#146C43]"
                                  : h2h.goalDiff < 0
                                  ? "text-[#B91C1C]"
                                  : "text-[#141413]"
                              )}
                            >
                              {h2h.goalDiff > 0 ? `+${h2h.goalDiff}` : h2h.goalDiff}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Home / Away Split */}
                      <div className="grid grid-cols-2 divide-x divide-[#EFECE5] border-t border-[#EFECE5] bg-[#F7F6F2]">
                        <div className="p-4">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            Como mandante
                          </span>
                          <span className="font-mono tabular-nums mt-1 block text-[13px] font-semibold text-[#141413]">
                            {h2h.homeWins}V · {h2h.homeDraws}E · {h2h.homeLosses}D
                          </span>
                          {h2hHomeTotal > 0 && (
                            <div className="mt-2 flex h-1 w-full overflow-hidden rounded-full bg-[#E6E3DB]">
                              <div
                                className="bg-[#146C43]"
                                style={{ width: `${(h2h.homeWins / h2hHomeTotal) * 100}%` }}
                              />
                              <div
                                className="bg-[#C7C3B8]"
                                style={{ width: `${(h2h.homeDraws / h2hHomeTotal) * 100}%` }}
                              />
                              <div
                                className="bg-[#B91C1C]"
                                style={{ width: `${(h2h.homeLosses / h2hHomeTotal) * 100}%` }}
                              />
                            </div>
                          )}
                        </div>
                        <div className="p-4">
                          <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                            Como visitante
                          </span>
                          <span className="font-mono tabular-nums mt-1 block text-[13px] font-semibold text-[#141413]">
                            {h2h.awayWins}V · {h2h.awayDraws}E · {h2h.awayLosses}D
                          </span>
                          {h2hAwayTotal > 0 && (
                            <div className="mt-2 flex h-1 w-full overflow-hidden rounded-full bg-[#E6E3DB]">
                              <div
                                className="bg-[#146C43]"
                                style={{ width: `${(h2h.awayWins / h2hAwayTotal) * 100}%` }}
                              />
                              <div
                                className="bg-[#C7C3B8]"
                                style={{ width: `${(h2h.awayDraws / h2hAwayTotal) * 100}%` }}
                              />
                              <div
                                className="bg-[#B91C1C]"
                                style={{ width: `${(h2h.awayLosses / h2hAwayTotal) * 100}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Biggest Win / Loss (clickable to inspect round) */}
                      {(h2hBiggestWin || h2hBiggestLoss) && (
                        <div className="grid grid-cols-1 divide-y divide-[#EFECE5] border-t border-[#EFECE5] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                          {h2hBiggestWin && (
                            <button
                              type="button"
                              onClick={() =>
                                setModalState({
                                  year: h2hBiggestWin.year,
                                  round: h2hBiggestWin.round,
                                })
                              }
                              className="group cursor-pointer p-4 text-left transition-colors hover:bg-[#FAF9F6]"
                            >
                              <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                                Maior vitória
                              </span>
                              <span className="font-mono tabular-nums mt-1 block text-[13px] font-semibold text-[#146C43]">
                                {team.code} {h2hBiggestWin.teamGoals} ×{" "}
                                {h2hBiggestWin.opponentGoals} {opponentTeam?.code}
                              </span>
                              <span className="font-mono text-[10.5px] text-[#8A877F]">
                                {h2hBiggestWin.year} · R{h2hBiggestWin.round}
                              </span>
                            </button>
                          )}
                          {h2hBiggestLoss && (
                            <button
                              type="button"
                              onClick={() =>
                                setModalState({
                                  year: h2hBiggestLoss.year,
                                  round: h2hBiggestLoss.round,
                                })
                              }
                              className="group cursor-pointer p-4 text-left transition-colors hover:bg-[#FAF9F6]"
                            >
                              <span className="font-mono block text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                                Maior derrota
                              </span>
                              <span className="font-mono tabular-nums mt-1 block text-[13px] font-semibold text-[#B91C1C]">
                                {team.code} {h2hBiggestLoss.teamGoals} ×{" "}
                                {h2hBiggestLoss.opponentGoals} {opponentTeam?.code}
                              </span>
                              <span className="font-mono text-[10.5px] text-[#8A877F]">
                                {h2hBiggestLoss.year} · R{h2hBiggestLoss.round}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Matchday-style Scrollable Match History */}
                  <div className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3 sm:px-5">
                      <span className="font-mono tabular-nums text-[10.5px] font-medium uppercase tracking-[0.07em] text-[#66645E]">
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

                    <div className="max-h-[450px] divide-y divide-[#EFECE5] overflow-y-auto">
                      {filteredH2hMatches.length === 0 ? (
                        <div className="py-12 text-center text-[13px] text-[#8A877F]">
                          Nenhum confronto com esse filtro.
                        </div>
                      ) : (
                        filteredH2hMatches.map((m, i) => {
                          const homeTeam = m.isHome ? team : opponentTeam;
                          const awayTeam = m.isHome ? opponentTeam : team;
                          const homeGoals = m.isHome ? m.teamGoals : m.opponentGoals;
                          const awayGoals = m.isHome ? m.opponentGoals : m.teamGoals;

                          return (
                            <button
                              key={`${m.year}-${m.round}-${i}`}
                              type="button"
                              onClick={() => setModalState({ year: m.year, round: m.round })}
                              className="group grid w-full cursor-pointer grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF9F6] sm:grid-cols-[140px_1fr_56px] sm:px-5"
                            >
                              {/* Date & Round */}
                              <div className="font-mono min-w-0">
                                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#141413]">
                                  <span>{m.year}</span>
                                  <span className="text-[10.5px] font-normal text-[#8A877F]">
                                    R{String(m.round).padStart(2, "0")}
                                  </span>
                                </div>
                                <span className="block truncate text-[10.5px] text-[#8A877F]">
                                  {formatDateBR(m.date)} · {m.isHome ? "Casa" : "Fora"}
                                </span>
                              </div>

                              {/* Centered Matchday Scoreboard */}
                              <div className="flex items-center justify-center gap-2 sm:gap-3">
                                <div className="flex items-center justify-end gap-1.5 sm:w-[76px]">
                                  <span
                                    className={cn(
                                      "font-mono text-[12px]",
                                      m.isHome
                                        ? "font-semibold text-[#141413]"
                                        : "text-[#66645E]"
                                    )}
                                  >
                                    {homeTeam?.code ?? ""}
                                  </span>
                                  {homeTeam && <ClubBadge team={homeTeam} size="xs" />}
                                </div>

                                <div className="font-mono tabular-nums inline-flex min-w-[54px] items-center justify-center gap-1 rounded-md border border-[#E6E3DB] bg-[#FAF9F6] px-2 py-0.5 text-[13px] font-semibold text-[#141413]">
                                  <span>{homeGoals}</span>
                                  <span className="text-[10px] font-normal text-[#9A978F]">×</span>
                                  <span>{awayGoals}</span>
                                </div>

                                <div className="flex items-center justify-start gap-1.5 sm:w-[76px]">
                                  {awayTeam && <ClubBadge team={awayTeam} size="xs" />}
                                  <span
                                    className={cn(
                                      "font-mono text-[12px]",
                                      !m.isHome
                                        ? "font-semibold text-[#141413]"
                                        : "text-[#66645E]"
                                    )}
                                  >
                                    {awayTeam?.code ?? ""}
                                  </span>
                                </div>
                              </div>

                              {/* Result Pill */}
                              <div className="flex justify-end">
                                <span
                                  className={cn(
                                    "font-mono inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-semibold",
                                    m.result === "W"
                                      ? "bg-[#146C43]/10 text-[#146C43]"
                                      : m.result === "D"
                                      ? "bg-[#F2F0EA] text-[#66645E]"
                                      : "bg-[#FEE2E2] text-[#B91C1C]"
                                  )}
                                >
                                  {m.result === "W" ? "V" : m.result === "D" ? "E" : "D"}
                                </span>
                              </div>
                            </button>
                          );
                        })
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

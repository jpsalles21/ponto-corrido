"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Table2 } from "lucide-react";
import { getSeasons, TEAMS_BY_ID } from "@/lib/data-loader";
import { computeCompetitionAnalytics } from "@/lib/standings";
import type { Competition } from "@/lib/types";
import { cn, formatDateBR, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";
import { StandingsModal } from "./StandingsModal";
import { StateRankingTable } from "./StateRankingTable";

type CompTab = "overview" | "states" | "rankings" | "seasons";
type RankingCategory = "all" | "venue" | "goals" | "extremes";

const RANKING_CATEGORY_OPTIONS: SegmentedOption<RankingCategory>[] = [
  { value: "all", label: "Todos" },
  { value: "venue", label: "Mandante & Visitante" },
  { value: "goals", label: "Ataque & Defesa" },
  { value: "extremes", label: "Pontos & Extremos" },
];

interface CompetitionDashboardProps {
  competition: Competition;
}

export function CompetitionDashboard({ competition }: CompetitionDashboardProps) {
  const seasons = useMemo(() => getSeasons(competition.id), [competition.id]);
  const analytics = useMemo(
    () => computeCompetitionAnalytics(competition.id, seasons),
    [competition.id, seasons]
  );
  const [modalYear, setModalYear] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<CompTab>("overview");
  const [rankingCat, setRankingCat] = useState<RankingCategory>("all");

  const bestCampTeam = TEAMS_BY_ID[analytics.bestCampaign.teamId];
  const worstCampTeam = TEAMS_BY_ID[analytics.worstCampaign.teamId];
  const bestAtkTeam = TEAMS_BY_ID[analytics.bestSingleAttack.teamId];
  const bestDefTeam = TEAMS_BY_ID[analytics.bestSingleDefense.teamId];
  const bigWin = analytics.biggestWinAllTime;
  const bigWinHome = bigWin ? TEAMS_BY_ID[bigWin.home] : undefined;
  const bigWinAway = bigWin ? TEAMS_BY_ID[bigWin.away] : undefined;
  const highMatch = analytics.highestScoringMatchAllTime;
  const highHome = highMatch ? TEAMS_BY_ID[highMatch.home] : undefined;
  const highAway = highMatch ? TEAMS_BY_ID[highMatch.away] : undefined;

  // Goals per season chronologically for bar chart
  const goalsChronological = useMemo(
    () => [...analytics.seasons].reverse(),
    [analytics.seasons]
  );
  const maxSeasonGoals = useMemo(
    () => Math.max(1, ...goalsChronological.map((s) => s.totalGoals)),
    [goalsChronological]
  );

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
            backgroundColor: competition.id === "serie-a" ? "#146C43" : "#2A9D8F",
          }}
        />
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {competition.logo && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={competition.logo}
                  alt={competition.name}
                  className="h-14 w-14 shrink-0 object-contain"
                />
              )}
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
                  Raio-X do Campeonato · {competition.fromYear}–{competition.toYear}
                </p>
                <h1 className="font-serif mt-0.5 text-[32px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[40px]">
                  {competition.name}
                </h1>
              </div>
            </div>

            <Link
              href={`/?divisao=${competition.id}&ano=${competition.toYear}&rodada=38`}
              className="inline-flex h-9 items-center gap-1.5 self-start rounded-md border border-[#E6E3DB] bg-white px-3.5 text-[12.5px] font-medium text-[#141413] transition-colors hover:border-[#141413] sm:self-auto"
            >
              Ver classificação {competition.toYear}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 flex items-center gap-6 overflow-x-auto border-t border-[#EFECE5] pt-1">
            {[
              { id: "overview" as const, label: "Visão Geral & Recordes" },
              { id: "states" as const, label: "Brasileirão de Estados" },
              { id: "rankings" as const, label: "Rankings & Hall da Fama" },
              {
                id: "seasons" as const,
                label: `Temporadas (${analytics.totalSeasons})`,
              },
            ].map((tab) => {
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
                      layoutId={`comp-tab-${competition.id}`}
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

      <AnimatePresence mode="wait">
        {/* ============================================================ */}
        {/* TAB 1: VISÃO GERAL & RECORDES                                */}
        {/* ============================================================ */}
        {activeTab === "overview" && (
          <motion.div
            key="comp-overview"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-7"
          >
            {/* Main KPI Strip */}
            <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] rounded-xl border border-[#E6E3DB] bg-white md:grid-cols-5 md:divide-x md:divide-y-0">
              <div className="p-4 sm:p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Gols Totais
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[34px] font-medium leading-none text-[#141413]">
                  {analytics.totalGoals.toLocaleString("pt-BR")}
                </div>
                <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                  {formatDecimal(analytics.avgGoalsPerMatch, 2)} / jogo ·{" "}
                  {analytics.totalMatches.toLocaleString("pt-BR")} jogos
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Média do Campeão
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[34px] font-medium leading-none text-[#92400E]">
                  {formatDecimal(analytics.avgChampionPoints, 1)}
                </div>
                <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                  pontos em {analytics.totalSeasons} edições
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Nota de Corte G4
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[34px] font-medium leading-none text-[#146C43]">
                  {formatDecimal(analytics.avgFourthPoints, 1)}
                </div>
                <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                  média do 4º colocado
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Nota de Corte Z4
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[34px] font-medium leading-none text-[#B91C1C]">
                  {formatDecimal(analytics.avgSixteenthPoints, 1)}
                </div>
                <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                  16º ({formatDecimal(analytics.avgSeventeenthPoints, 1)} no 17º)
                </p>
              </div>

              <div className="col-span-2 p-4 sm:p-5 md:col-span-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Disciplina (Súmulas)
                </span>
                <div className="font-mono tabular-nums mt-2 flex items-center gap-3 text-[18px] font-semibold text-[#141413]">
                  <span className="inline-flex items-center gap-1.5" title="Cartões amarelos">
                    <span className="h-3.5 w-2.5 rounded-[1px] bg-[#EAB308]" />
                    {analytics.totalYellowCards.toLocaleString("pt-BR")}
                  </span>
                  <span className="inline-flex items-center gap-1.5" title="Cartões vermelhos">
                    <span className="h-3.5 w-2.5 rounded-[1px] bg-[#DC2626]" />
                    {analytics.totalRedCards.toLocaleString("pt-BR")}
                  </span>
                </div>
                <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                  {formatDecimal(analytics.avgYellowPerMatch, 1)} CA ·{" "}
                  {formatDecimal(analytics.avgRedPerMatch, 2)} CV / jogo
                </p>
              </div>
            </section>

            {/* Home Field Distribution Bar */}
            <section className="rounded-xl border border-[#E6E3DB] bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#8A877F]">
                  Fator Casa · Distribuição histórica em{" "}
                  {analytics.totalMatches.toLocaleString("pt-BR")} jogos
                </span>
                <div className="font-mono tabular-nums flex items-center gap-4 text-[12px] font-semibold">
                  <span className="text-[#146C43]">
                    Mandantes {formatDecimal(analytics.homeWinPct, 1)}%
                  </span>
                  <span className="text-[#66645E]">
                    Empates {formatDecimal(analytics.drawPct, 1)}%
                  </span>
                  <span className="text-[#B91C1C]">
                    Visitantes {formatDecimal(analytics.awayWinPct, 1)}%
                  </span>
                </div>
              </div>
              <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-xs bg-[#EFECE5]">
                <div className="bg-[#146C43]" style={{ width: `${analytics.homeWinPct}%` }} />
                <div className="bg-[#C7C3B8]" style={{ width: `${analytics.drawPct}%` }} />
                <div className="bg-[#B91C1C]" style={{ width: `${analytics.awayWinPct}%` }} />
              </div>
            </section>

            {/* Champions Tally + 8 All-Time Records */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <section className="lg:col-span-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                  Galeria · {competition.fromYear}–{competition.toYear}
                </p>
                <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
                  Maiores campeões do período
                </h2>

                <div className="mt-4 divide-y divide-[#EFECE5] rounded-lg border border-[#E6E3DB] bg-white">
                  {analytics.championsTally.map((item) => {
                    const team = TEAMS_BY_ID[item.teamId];
                    if (!team) return null;
                    return (
                      <Link
                        key={item.teamId}
                        href={`/times/${item.teamId}?divisao=${competition.id}`}
                        className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#F7F6F2]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <ClubBadge team={team} size="sm" />
                          <div className="min-w-0">
                            <span className="block truncate text-[13.5px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                              {team.name}
                            </span>
                            <span className="font-mono tabular-nums block truncate text-[11px] text-[#8A877F]">
                              {item.years.join(", ")}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums shrink-0 rounded-[4px] bg-[#FEF3C7] px-2 py-0.5 text-[12px] font-semibold text-[#92400E]">
                          {item.titles}×
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-7 lg:border-l lg:border-[#E6E3DB] lg:pl-7">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                  Marcas Históricas
                </p>
                <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
                  Recordes da era dos 20 clubes
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {bestCampTeam && (
                    <Link
                      href={`/campeonatos/${competition.id}/${analytics.bestCampaign.year}`}
                      className="group rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#146C43]">
                        Melhor campanha
                      </span>
                      <div className="mt-2 flex items-center gap-2.5">
                        <ClubBadge team={bestCampTeam} size="sm" />
                        <div>
                          <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                            {bestCampTeam.shortName} ({analytics.bestCampaign.year})
                          </p>
                          <p className="font-mono tabular-nums text-[12px] text-[#66645E]">
                            {analytics.bestCampaign.points} pts · {analytics.bestCampaign.wins}V ·
                            SG +{analytics.bestCampaign.goalDiff}
                          </p>
                        </div>
                      </div>
                    </Link>
                  )}

                  {worstCampTeam && (
                    <Link
                      href={`/campeonatos/${competition.id}/${analytics.worstCampaign.year}`}
                      className="group rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#B91C1C]">
                        Pior campanha
                      </span>
                      <div className="mt-2 flex items-center gap-2.5">
                        <ClubBadge team={worstCampTeam} size="sm" />
                        <div>
                          <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                            {worstCampTeam.shortName} ({analytics.worstCampaign.year})
                          </p>
                          <p className="font-mono tabular-nums text-[12px] text-[#66645E]">
                            {analytics.worstCampaign.points} pts · {analytics.worstCampaign.wins}V
                            · SG {analytics.worstCampaign.goalDiff}
                          </p>
                        </div>
                      </div>
                    </Link>
                  )}

                  {bestAtkTeam && (
                    <Link
                      href={`/campeonatos/${competition.id}/${analytics.bestSingleAttack.year}`}
                      className="group rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Melhor ataque numa edição
                      </span>
                      <div className="mt-2 flex items-center gap-2.5">
                        <ClubBadge team={bestAtkTeam} size="sm" />
                        <div>
                          <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                            {bestAtkTeam.shortName} ({analytics.bestSingleAttack.year})
                          </p>
                          <p className="font-mono tabular-nums text-[12px] text-[#66645E]">
                            {analytics.bestSingleAttack.goalsFor} gols marcados
                          </p>
                        </div>
                      </div>
                    </Link>
                  )}

                  {bestDefTeam && (
                    <Link
                      href={`/campeonatos/${competition.id}/${analytics.bestSingleDefense.year}`}
                      className="group rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Melhor defesa numa edição
                      </span>
                      <div className="mt-2 flex items-center gap-2.5">
                        <ClubBadge team={bestDefTeam} size="sm" />
                        <div>
                          <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                            {bestDefTeam.shortName} ({analytics.bestSingleDefense.year})
                          </p>
                          <p className="font-mono tabular-nums text-[12px] text-[#66645E]">
                            {analytics.bestSingleDefense.goalsAgainst} gols sofridos
                          </p>
                        </div>
                      </div>
                    </Link>
                  )}

                  <Link
                    href={`/campeonatos/${competition.id}/${analytics.highestScoringSeason.year}`}
                    className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                      Edição mais goleadora
                    </span>
                    <div className="mt-2">
                      <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                        Temporada {analytics.highestScoringSeason.year}
                      </p>
                      <p className="font-mono tabular-nums text-[12px] text-[#66645E]">
                        {analytics.highestScoringSeason.totalGoals} gols ·{" "}
                        {formatDecimal(analytics.highestScoringSeason.avgGoalsPerMatch, 2)}/jogo
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/campeonatos/${competition.id}/${analytics.lowestScoringSeason.year}`}
                    className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                      Edição menos goleadora
                    </span>
                    <div className="mt-2">
                      <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                        Temporada {analytics.lowestScoringSeason.year}
                      </p>
                      <p className="font-mono tabular-nums text-[12px] text-[#66645E]">
                        {analytics.lowestScoringSeason.totalGoals} gols ·{" "}
                        {formatDecimal(analytics.lowestScoringSeason.avgGoalsPerMatch, 2)}/jogo
                      </p>
                    </div>
                  </Link>

                  {bigWin && bigWinHome && bigWinAway && (
                    <Link
                      href={`/campeonatos/${competition.id}/${bigWin.year}`}
                      className="group rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Maior goleada registrada
                      </span>
                      <div className="mt-2">
                        <p className="font-mono tabular-nums text-[13.5px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                          {bigWinHome.shortName} {bigWin.homeGoals} × {bigWin.awayGoals}{" "}
                          {bigWinAway.shortName}
                        </p>
                        <p className="font-mono text-[11.5px] text-[#66645E]">
                          {bigWin.year} · R{bigWin.round} · {formatDateBR(bigWin.date)}
                        </p>
                      </div>
                    </Link>
                  )}

                  {highMatch && highHome && highAway && (
                    <Link
                      href={`/campeonatos/${competition.id}/${highMatch.year}`}
                      className="group rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                        Jogo com mais gols ({highMatch.totalGoals})
                      </span>
                      <div className="mt-2">
                        <p className="font-mono tabular-nums text-[13.5px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                          {highHome.shortName} {highMatch.homeGoals} × {highMatch.awayGoals}{" "}
                          {highAway.shortName}
                        </p>
                        <p className="font-mono text-[11.5px] text-[#66645E]">
                          {highMatch.year} · R{highMatch.round} · {formatDateBR(highMatch.date)}
                        </p>
                      </div>
                    </Link>
                  )}
                </div>
              </section>
            </div>

            {/* Goals per Season Bar Chart */}
            <section className="rounded-xl border border-[#E6E3DB] bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#8A877F]">
                    Evolução Histórica
                  </p>
                  <h2 className="font-serif mt-0.5 text-[22px] font-medium text-[#141413]">
                    Gols marcados por temporada ({competition.fromYear}–{competition.toYear})
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#8A877F]">
                  Clique no ano para abrir o Raio-X
                </span>
              </div>

              <div className="mt-5 flex h-40 items-end gap-1.5 overflow-x-auto pb-1 pt-4">
                {goalsChronological.map((s) => {
                  const pct = (s.totalGoals / maxSeasonGoals) * 100;
                  const isMax = s.year === analytics.highestScoringSeason.year;
                  return (
                    <Link
                      key={s.year}
                      href={`/campeonatos/${competition.id}/${s.year}`}
                      title={`${s.year}: ${s.totalGoals} gols (${formatDecimal(
                        s.avgGoalsPerMatch,
                        2
                      )}/jogo)`}
                      className="group flex min-w-[30px] flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="font-mono tabular-nums text-[9px] text-[#8A877F] opacity-0 transition-opacity group-hover:opacity-100">
                        {s.totalGoals}
                      </span>
                      <div className="flex h-24 w-full items-end">
                        <div
                          className={cn(
                            "w-full rounded-t-[3px] transition-colors",
                            isMax
                              ? "bg-[#146C43]"
                              : "bg-[#141413]/20 group-hover:bg-[#146C43]"
                          )}
                          style={{ height: `${Math.max(12, pct)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[9.5px] text-[#66645E] group-hover:text-[#141413]">
                        {String(s.year).slice(-2)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </motion.div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: BRASILEIRÃO DE ESTADOS                                */}
        {/* ============================================================ */}
        {activeTab === "states" && (
          <motion.div
            key="comp-states"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-4"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
                Campeonato Brasileiro de Estados · {competition.shortName}
              </p>
              <h2 className="font-serif mt-0.5 text-[24px] font-medium text-[#141413]">
                Desempenho médio por estado ({competition.fromYear}–{competition.toYear})
              </h2>
              <p className="mt-1 text-[13px] text-[#66645E]">
                Médias ponderadas pelas participações dos clubes de cada unidade federativa.
              </p>
            </div>
            <StateRankingTable rows={analytics.stateRankings} competitionId={competition.id} />
          </motion.div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: RANKINGS & HALL DA FAMA                               */}
        {/* ============================================================ */}
        {activeTab === "rankings" && (
          <motion.div
            key="comp-rankings"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-5"
          >
            {/* Category Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E3DB] bg-white px-4 py-3">
              <div>
                <span className="font-mono block text-[10px] uppercase tracking-[0.08em] text-[#8A877F]">
                  Hall da Fama · {competition.shortName}
                </span>
                <p className="text-[12.5px] text-[#66645E]">
                  Top 10 melhores e piores marcas da era dos pontos corridos ({competition.fromYear}–
                  {competition.toYear}).
                </p>
              </div>
              <SegmentedControl
                options={RANKING_CATEGORY_OPTIONS}
                value={rankingCat}
                onChange={setRankingCat}
                layoutId="comp-ranking-cat"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* ---- MANDANTE & VISITANTE ---- */}
              {(rankingCat === "all" || rankingCat === "venue") && (
                <>
                  {/* Melhores Mandantes (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Melhores mandantes (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Maior pontuação jogando em casa numa temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topHomeSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`th-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono w-5 shrink-0 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="truncate font-medium text-[#141413]">
                                {t.shortName}
                              </span>
                              <span className="font-mono truncate text-[11px] text-[#8A877F]">
                                {rec.year} · {rec.secondary}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#146C43]">
                              {rec.value} pts
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Melhores Visitantes (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Melhores visitantes (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Maior pontuação jogando fora de casa numa temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topAwaySingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`ta-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono w-5 shrink-0 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="truncate font-medium text-[#141413]">
                                {t.shortName}
                              </span>
                              <span className="font-mono truncate text-[11px] text-[#8A877F]">
                                {rec.year} · {rec.secondary}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#146C43]">
                              {rec.value} pts
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Piores Mandantes (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Piores mandantes (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Menor pontuação jogando em casa numa temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.worstHomeSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`wh-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono w-5 shrink-0 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="truncate font-medium text-[#141413]">
                                {t.shortName}
                              </span>
                              <span className="font-mono truncate text-[11px] text-[#8A877F]">
                                {rec.year} · {rec.secondary}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#B91C1C]">
                              {rec.value} pts
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Piores Visitantes (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Piores visitantes (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Menor pontuação jogando fora de casa numa temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.worstAwaySingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`wa-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono w-5 shrink-0 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="truncate font-medium text-[#141413]">
                                {t.shortName}
                              </span>
                              <span className="font-mono truncate text-[11px] text-[#8A877F]">
                                {rec.year} · {rec.secondary}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#B91C1C]">
                              {rec.value} pts
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Melhores Mandantes Históricos */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Melhores mandantes históricos
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Maior aproveitamento em casa · mín. 5 temporadas
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topHomeAllTime.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`tha-${rec.teamId}`}
                            href={`/times/${rec.teamId}?divisao=${competition.id}`}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono w-5 shrink-0 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="truncate font-medium text-[#141413]">
                                {t.shortName}
                              </span>
                              <span className="font-mono truncate text-[11px] text-[#8A877F]">
                                {rec.wins}V em {rec.played}J ({rec.seasonsPlayed} temp.)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#146C43]">
                              {formatDecimal(rec.efficiency, 1)}%
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Melhores Visitantes Históricos */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Melhores visitantes históricos
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Maior aproveitamento fora de casa · mín. 5 temporadas
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topAwayAllTime.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`taa-${rec.teamId}`}
                            href={`/times/${rec.teamId}?divisao=${competition.id}`}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono w-5 shrink-0 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="truncate font-medium text-[#141413]">
                                {t.shortName}
                              </span>
                              <span className="font-mono truncate text-[11px] text-[#8A877F]">
                                {rec.wins}V em {rec.played}J ({rec.seasonsPlayed} temp.)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#146C43]">
                              {formatDecimal(rec.efficiency, 1)}%
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {/* ---- ATAQUE & DEFESA ---- */}
              {(rankingCat === "all" || rankingCat === "goals") && (
                <>
                  {/* Defesas Menos Vazadas (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Defesas menos vazadas (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Menos gols sofridos em uma única temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topDefensesSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`td-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.year} ({rec.position}º)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                              {rec.value} GC
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Melhores Ataques (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Melhores ataques (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Mais gols marcados em uma única temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topAttacksSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`tatk-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.year} ({rec.position}º)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                              {rec.value} GP
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Defesas Mais Vazadas (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Defesas mais vazadas (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Mais gols sofridos em uma única temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.worstDefensesSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`wd-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.year} ({rec.position}º)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#B91C1C]">
                              {rec.value} GC
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Ataques Menos Produtivos (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Ataques menos produtivos (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Menos gols marcados em uma única temporada
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.worstAttacksSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`watk-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.year} ({rec.position}º)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#B91C1C]">
                              {rec.value} GP
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Melhores Defesas por Clube (média) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Melhores defesas por clube (média)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Menor média de gols sofridos por jogo · mín. 5 temporadas
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topDefensesAllTime.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={rec.teamId}
                            href={`/times/${rec.teamId}?divisao=${competition.id}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.seasonsPlayed} temp. ({rec.goalsAgainst} GC)
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                              {formatDecimal(rec.avgGoalsAgainstPerMatch, 2)}/J
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Maiores Ataques Acumulados */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Maiores ataques acumulados
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Total de gols marcados no período ({competition.fromYear}–{competition.toYear})
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topAttacksAllTime.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={rec.teamId}
                            href={`/times/${rec.teamId}?divisao=${competition.id}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {formatDecimal(rec.avgGoalsForPerMatch, 2)}/J
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                              {rec.goalsFor.toLocaleString("pt-BR")} gols
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Mais Jogos sem Sofrer Gol */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Mais jogos sem sofrer gol
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Clean sheets acumulados na divisão
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topCleanSheetsAllTime.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={rec.teamId}
                            href={`/times/${rec.teamId}?divisao=${competition.id}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {formatDecimal(rec.pct, 0)}% dos jogos
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                              {rec.cleanSheets} jogos
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {/* ---- PONTOS & EXTREMOS ---- */}
              {(rankingCat === "all" || rankingCat === "extremes") && (
                <>
                  {/* Maiores Pontuações (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Maiores pontuações (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Recordes de pontos nos pontos corridos
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.topPointsSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`tp-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.year} · {rec.secondary}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#92400E]">
                              {rec.value} pts
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  {/* Piores Campanhas (1 edição) */}
                  <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                    <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                      <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                        Piores campanhas (1 edição)
                      </h3>
                      <p className="font-mono text-[10.5px] text-[#8A877F]">
                        Menores pontuações finais na era dos pontos corridos
                      </p>
                    </div>
                    <div className="divide-y divide-[#EFECE5]">
                      {analytics.worstPointsSingleSeason.map((rec, i) => {
                        const t = TEAMS_BY_ID[rec.teamId];
                        if (!t) return null;
                        return (
                          <Link
                            key={`wp-${rec.teamId}-${rec.year}-${i}`}
                            href={`/campeonatos/${competition.id}/${rec.year}`}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-[#FAF9F6]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                                {i + 1}º
                              </span>
                              <ClubBadge team={t} size="xs" />
                              <span className="font-medium text-[#141413]">{t.shortName}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                {rec.year} · {rec.secondary}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#B91C1C]">
                              {rec.value} pts
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}
            </div>
          </motion.div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: TODAS AS TEMPORADAS                                   */}
        {/* ============================================================ */}
        {activeTab === "seasons" && (
          <motion.section
            key="comp-seasons"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-3"
          >
            <div className="overflow-x-auto rounded-lg border border-[#E6E3DB] bg-white">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#66645E] sm:text-[10.5px] sm:tracking-[0.06em]">
                    <th className="py-2.5 pl-3 pr-1.5 sm:py-3 sm:pl-4 sm:pr-2">Ano</th>
                    <th className="px-1.5 py-2.5 sm:px-2 sm:py-3">Campeão</th>
                    <th className="hidden px-2 py-3 sm:table-cell">Vice</th>
                    <th className="hidden px-2 py-3 text-right md:table-cell">Corte G4</th>
                    <th className="hidden px-2 py-3 text-right md:table-cell">Corte Z4 (16º)</th>
                    <th className="hidden px-2 py-3 text-right md:table-cell">Gols</th>
                    <th className="py-2.5 pl-1.5 pr-3 text-right sm:py-3 sm:pl-2 sm:pr-4">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE5] text-[12.5px] sm:text-[13px]">
                  {analytics.seasons.map((row) => {
                    const champ = TEAMS_BY_ID[row.championId];
                    const runner = TEAMS_BY_ID[row.runnerUpId];
                    return (
                      <tr key={row.year} className="group transition-colors hover:bg-[#F7F6F2]">
                        <td className="font-mono tabular-nums py-2.5 pl-3 pr-1.5 font-semibold text-[#141413] sm:py-3 sm:pl-4 sm:pr-2">
                          <Link
                            href={`/campeonatos/${competition.id}/${row.year}`}
                            className="hover:text-[#146C43]"
                          >
                            {row.year}
                          </Link>
                        </td>
                        <td className="px-1.5 py-2.5 sm:px-2 sm:py-3">
                          {champ && (
                            <Link
                              href={`/times/${champ.id}?divisao=${competition.id}`}
                              className="inline-flex items-center gap-1.5 font-medium text-[#141413] hover:text-[#146C43] sm:gap-2"
                            >
                              <ClubBadge team={champ} size="xs" />
                              <span className="max-w-[105px] truncate sm:max-w-none">
                                {champ.shortName}
                              </span>
                              <span className="font-mono tabular-nums text-[11px] text-[#92400E] sm:text-[11.5px]">
                                {row.championPoints}p
                              </span>
                            </Link>
                          )}
                        </td>
                        <td className="hidden px-2 py-3 sm:table-cell">
                          {runner && (
                            <Link
                              href={`/times/${runner.id}?divisao=${competition.id}`}
                              className="inline-flex items-center gap-2 text-[#66645E] hover:text-[#141413]"
                            >
                              <ClubBadge team={runner} size="xs" />
                              <span>{runner.shortName}</span>
                              <span className="font-mono tabular-nums text-[11.5px] text-[#8A877F]">
                                {row.runnerUpPoints}p
                              </span>
                            </Link>
                          )}
                        </td>
                        <td className="font-mono tabular-nums hidden px-2 py-3 text-right text-[12px] text-[#146C43] md:table-cell">
                          {row.fourthPoints} pts
                        </td>
                        <td className="font-mono tabular-nums hidden px-2 py-3 text-right text-[12px] text-[#66645E] md:table-cell">
                          {row.sixteenthPoints} pts
                        </td>
                        <td className="font-mono tabular-nums hidden px-2 py-3 text-right text-[12px] text-[#66645E] md:table-cell">
                          {row.totalGoals} ({formatDecimal(row.avgGoalsPerMatch, 2)})
                        </td>
                        <td className="py-2.5 pl-1.5 pr-3 text-right sm:py-3 sm:pl-2 sm:pr-4">
                          <div className="inline-flex items-center gap-2.5 sm:gap-3">
                            <button
                              type="button"
                              onClick={() => setModalYear(row.year)}
                              aria-label={`Ver tabela de ${row.year}`}
                              className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
                            >
                              <Table2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Tabela</span>
                            </button>
                            <Link
                              href={`/campeonatos/${competition.id}/${row.year}`}
                              className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#146C43] hover:underline"
                            >
                              Raio-X
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <StandingsModal
        open={modalYear !== null}
        onClose={() => setModalYear(null)}
        competitionId={competition.id}
        year={modalYear ?? competition.toYear}
        initialRound={seasons.find((s) => s.year === modalYear)?.totalRounds ?? 38}
      />
    </motion.div>
  );
}

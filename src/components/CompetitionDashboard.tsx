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
import { StandingsModal } from "./StandingsModal";

type CompTab = "overview" | "seasons";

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

  const bestCampTeam = TEAMS_BY_ID[analytics.bestCampaign.teamId];
  const worstCampTeam = TEAMS_BY_ID[analytics.worstCampaign.teamId];
  const bestAtkTeam = TEAMS_BY_ID[analytics.bestSingleAttack.teamId];
  const bestDefTeam = TEAMS_BY_ID[analytics.bestSingleDefense.teamId];
  const bigWin = analytics.biggestWinAllTime;
  const bigWinHome = bigWin ? TEAMS_BY_ID[bigWin.home] : undefined;
  const bigWinAway = bigWin ? TEAMS_BY_ID[bigWin.away] : undefined;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-8"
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

          <div className="mt-6 flex items-center gap-6 border-t border-[#EFECE5] pt-1">
            {[
              { id: "overview" as const, label: "Visão Geral & Recordes" },
              {
                id: "seasons" as const,
                label: `Todas as Temporadas (${analytics.totalSeasons})`,
              },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative cursor-pointer py-3 text-[13.5px] font-medium transition-colors",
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
        {activeTab === "overview" ? (
          <motion.div
            key="comp-overview"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-7"
          >
            {/* Editorial Stat Strip */}
            <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] rounded-xl border border-[#E6E3DB] bg-white md:grid-cols-5 md:divide-x md:divide-y-0">
              <div className="p-4 sm:p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Gols Totais
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[34px] font-medium leading-none text-[#141413]">
                  {analytics.totalGoals.toLocaleString("pt-BR")}
                </div>
                <p className="font-mono tabular-nums mt-2 text-[11px] text-[#66645E]">
                  {formatDecimal(analytics.avgGoalsPerMatch, 2)} gols / jogo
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
                  <span className="inline-flex items-center gap-1.5" title="Total de cartões amarelos">
                    <span className="h-3.5 w-2.5 rounded-[1px] bg-[#EAB308]" />
                    {analytics.totalYellowCards.toLocaleString("pt-BR")}
                  </span>
                  <span className="inline-flex items-center gap-1.5" title="Total de cartões vermelhos">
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

            {/* Split: Champions Tally + All-Time Records */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Champions Tally */}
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

        {/* Historical Records */}
        <section className="lg:col-span-7 lg:border-l lg:border-[#E6E3DB] lg:pl-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
            Marcas Históricas
          </p>
          <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
            Recordes da era dos 20 clubes
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#E6E3DB] bg-[#E6E3DB] sm:grid-cols-2">
            {bestCampTeam && (
              <Link
                href={`/campeonatos/${competition.id}/${analytics.bestCampaign.year}`}
                className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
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
                      {analytics.bestCampaign.points} pts · {analytics.bestCampaign.wins}V · SG +
                      {analytics.bestCampaign.goalDiff}
                    </p>
                  </div>
                </div>
              </Link>
            )}

            {worstCampTeam && (
              <Link
                href={`/campeonatos/${competition.id}/${analytics.worstCampaign.year}`}
                className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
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
                      {analytics.worstCampaign.points} pts · {analytics.worstCampaign.wins}V · SG{" "}
                      {analytics.worstCampaign.goalDiff}
                    </p>
                  </div>
                </div>
              </Link>
            )}

            {bestAtkTeam && (
              <Link
                href={`/campeonatos/${competition.id}/${analytics.bestSingleAttack.year}`}
                className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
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
                className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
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

            {bigWin && bigWinHome && bigWinAway && (
              <Link
                href={`/campeonatos/${competition.id}/${bigWin.year}`}
                className="group bg-white p-4 transition-colors hover:bg-[#FAF9F6]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  Maior goleada registrada
                </span>
                <div className="mt-2">
                  <p className="font-mono tabular-nums text-[13.5px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                    {bigWinHome.shortName} {bigWin.homeGoals}–{bigWin.awayGoals}{" "}
                    {bigWinAway.shortName}
                  </p>
                  <p className="font-mono text-[11.5px] text-[#66645E]">
                    {bigWin.year} · R{bigWin.round} · {formatDateBR(bigWin.date)}
                  </p>
                </div>
              </Link>
            )}
          </div>
        </section>
            </div>
          </motion.div>
        ) : (
          <motion.section
            key="comp-seasons"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-3"
          >
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
            Arquivo por Edição
          </p>
          <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
            Todas as temporadas ({competition.fromYear}–{competition.toYear})
          </h2>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#E6E3DB] bg-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#66645E]">
                <th className="py-2.5 pl-4 pr-2">Ano</th>
                <th className="px-2 py-2.5">Campeão</th>
                <th className="px-2 py-2.5">Vice</th>
                <th className="hidden px-2 py-2.5 text-right md:table-cell">Corte G4</th>
                <th className="hidden px-2 py-2.5 text-right md:table-cell">Corte Z4 (16º)</th>
                <th className="hidden px-2 py-2.5 text-right sm:table-cell">Gols</th>
                <th className="py-2.5 pl-2 pr-4 text-right">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5] text-[13px]">
              {analytics.seasons.map((row) => {
                const champ = TEAMS_BY_ID[row.championId];
                const runner = TEAMS_BY_ID[row.runnerUpId];
                return (
                  <tr key={row.year} className="group transition-colors hover:bg-[#F7F6F2]">
                    <td className="font-mono tabular-nums py-2.5 pl-4 pr-2 font-semibold text-[#141413]">
                      <Link
                        href={`/campeonatos/${competition.id}/${row.year}`}
                        className="hover:text-[#146C43]"
                      >
                        {row.year}
                      </Link>
                    </td>
                    <td className="px-2 py-2.5">
                      {champ && (
                        <Link
                          href={`/times/${champ.id}?divisao=${competition.id}`}
                          className="inline-flex items-center gap-2 font-medium text-[#141413] hover:text-[#146C43]"
                        >
                          <ClubBadge team={champ} size="xs" />
                          <span>{champ.shortName}</span>
                          <span className="font-mono tabular-nums text-[11.5px] text-[#92400E]">
                            {row.championPoints}p
                          </span>
                        </Link>
                      )}
                    </td>
                    <td className="px-2 py-2.5">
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
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12px] text-[#146C43] md:table-cell">
                      {row.fourthPoints} pts
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12px] text-[#66645E] md:table-cell">
                      {row.sixteenthPoints} pts
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[12px] text-[#66645E] sm:table-cell">
                      {row.totalGoals} ({formatDecimal(row.avgGoalsPerMatch, 2)})
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setModalYear(row.year)}
                          className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
                        >
                          <Table2 className="h-3.5 w-3.5" />
                          Tabela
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
        initialRound={
          seasons.find((s) => s.year === modalYear)?.totalRounds ?? 38
        }
      />
    </motion.div>
  );
}

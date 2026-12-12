"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, GitCompareArrows } from "lucide-react";
import { getAvailableYears, getSeason, TEAMS_BY_ID } from "@/lib/data-loader";
import { computeSeasonDetail } from "@/lib/standings";
import type { Competition } from "@/lib/types";
import { cn, formatDateBR, formatDecimal } from "@/lib/utils";
import { ClinchBadge } from "./ClinchBadge";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";

interface SeasonDetailDashboardProps {
  competition: Competition;
  year: number;
}

export function SeasonDetailDashboard({
  competition,
  year,
}: SeasonDetailDashboardProps) {
  const router = useRouter();
  const years = useMemo(() => getAvailableYears(competition.id), [competition.id]);
  const season = useMemo(() => getSeason(year, competition.id), [year, competition.id]);

  const detail = useMemo(() => {
    if (!season) return null;
    return computeSeasonDetail(season);
  }, [season]);

  const yearOptions = useMemo(
    () => [...years].reverse().map((y) => ({ value: y, label: String(y) })),
    [years]
  );

  if (!season || !detail) return null;

  const champTeam = TEAMS_BY_ID[detail.champion.teamId];
  const runnerTeam = TEAMS_BY_ID[detail.runnerUp.teamId];

  const awards: {
    label: string;
    team: (typeof TEAMS_BY_ID)[string] | undefined;
    value: string;
    tone?: "positive" | "negative" | "neutral";
  }[] = [
    {
      label: "Melhor ataque",
      team: TEAMS_BY_ID[detail.bestAttack.teamId],
      value: `${detail.bestAttack.goalsFor} gols pró`,
      tone: "positive",
    },
    {
      label: "Melhor defesa",
      team: TEAMS_BY_ID[detail.bestDefense.teamId],
      value: `${detail.bestDefense.goalsAgainst} gols sofridos`,
      tone: "positive",
    },
    {
      label: "Melhor mandante",
      team: TEAMS_BY_ID[detail.bestHome.teamId],
      value: `${detail.bestHome.points} pts (${detail.bestHome.wins}V ${detail.bestHome.draws}E ${detail.bestHome.losses}D)`,
      tone: "positive",
    },
    {
      label: "Melhor visitante",
      team: TEAMS_BY_ID[detail.bestAway.teamId],
      value: `${detail.bestAway.points} pts (${detail.bestAway.wins}V ${detail.bestAway.draws}E ${detail.bestAway.losses}D)`,
      tone: "positive",
    },
    {
      label: "Pior mandante",
      team: TEAMS_BY_ID[detail.worstHome.teamId],
      value: `${detail.worstHome.points} pts (${detail.worstHome.wins}V ${detail.worstHome.draws}E ${detail.worstHome.losses}D)`,
      tone: "negative",
    },
    {
      label: "Pior visitante",
      team: TEAMS_BY_ID[detail.worstAway.teamId],
      value: `${detail.worstAway.points} pts (${detail.worstAway.wins}V ${detail.worstAway.draws}E ${detail.worstAway.losses}D)`,
      tone: "negative",
    },
    {
      label: "Pior ataque",
      team: TEAMS_BY_ID[detail.worstAttack.teamId],
      value: `${detail.worstAttack.goalsFor} gols pró`,
      tone: "negative",
    },
    {
      label: "Defesa mais vazada",
      team: TEAMS_BY_ID[detail.worstDefense.teamId],
      value: `${detail.worstDefense.goalsAgainst} gols sofridos`,
      tone: "negative",
    },
    {
      label: "Campeão do 1º turno",
      team: TEAMS_BY_ID[detail.firstHalfChampion.teamId],
      value: `${detail.firstHalfChampion.points} pts nas 19 primeiras`,
      tone: "neutral",
    },
    {
      label: "Campeão do 2º turno",
      team: TEAMS_BY_ID[detail.secondHalfChampion.teamId],
      value: `${detail.secondHalfChampion.points} pts no returno`,
      tone: "neutral",
    },
    ...(detail.cleanSheetsLeader
      ? [
          {
            label: "Mais jogos sem sofrer gol",
            team: TEAMS_BY_ID[detail.cleanSheetsLeader.teamId],
            value: `${detail.cleanSheetsLeader.count} partidas invicto na defesa`,
            tone: "positive" as const,
          },
        ]
      : []),
    ...(detail.mostDisciplined
      ? [
          {
            label: "Mais disciplinado",
            team: TEAMS_BY_ID[detail.mostDisciplined.teamId],
            value: `${detail.mostDisciplined.yellowCards} CA · ${detail.mostDisciplined.redCards} CV`,
            tone: "positive" as const,
          },
        ]
      : []),
    ...(detail.leastDisciplined
      ? [
          {
            label: "Mais cartões recebidos",
            team: TEAMS_BY_ID[detail.leastDisciplined.teamId],
            value: `${detail.leastDisciplined.yellowCards} CA · ${detail.leastDisciplined.redCards} CV`,
            tone: "negative" as const,
          },
        ]
      : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-8"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/campeonatos/${competition.id}`}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para {competition.shortName}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            options={yearOptions}
            value={year}
            onChange={(y) => router.push(`/campeonatos/${competition.id}/${y}`)}
            ariaLabel="Trocar temporada"
            align="right"
            compact
            triggerClassName="font-mono tabular-nums font-semibold"
            menuClassName="min-w-[106px]"
          />

          <Link
            href={`/comparar?divA=${competition.id}&anoA=${year}&divB=${competition.id}&anoB=${Math.max(
              2006,
              year - 1
            )}&rodada=38`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E6E3DB] bg-white px-2.5 text-[12px] font-medium text-[#141413] hover:border-[#141413]"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Comparar
          </Link>

          <Link
            href={`/?divisao=${competition.id}&ano=${year}&rodada=38`}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#141413] px-3 text-[12px] font-medium text-[#FAF9F6] hover:bg-[#2E2D2A]"
          >
            Explorar rodadas
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Editorial Season Hero Card */}
      <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        <div
          className="h-[3px] w-full"
          style={{
            backgroundColor: competition.id === "serie-a" ? "#146C43" : "#2A9D8F",
          }}
        />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            {competition.logo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={competition.logo}
                alt={competition.shortName}
                className="h-13 w-13 shrink-0 object-contain"
              />
            )}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
                Raio-X da Edição · {competition.shortName}
              </p>
              <h1 className="font-serif mt-0.5 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[42px]">
                Brasileirão {competition.shortName}{" "}
                <span className="tabular-nums italic">{year}</span>
              </h1>
            </div>
          </div>

          {champTeam && (
            <Link
              href={`/times/${champTeam.id}?divisao=${competition.id}`}
              className="group flex items-center gap-3 rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-4 py-2.5 transition-colors hover:border-[#141413]"
            >
              <ClubBadge team={champTeam} size="md" />
              <div>
                <span className="font-mono block text-[10px] uppercase tracking-[0.08em] text-[#92400E]">
                  Campeão {year}
                  {detail.champion.clinch && ` · Confirmado na R${detail.champion.clinch.round}`}
                </span>
                <span className="text-[15px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                  {champTeam.name}
                </span>
                <span className="font-mono tabular-nums ml-2 text-[12px] text-[#66645E]">
                  {detail.champion.points} pts
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Season Numbers Strip */}
      <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] border-b border-[#E6E3DB] pb-6 md:grid-cols-5 md:divide-x md:divide-y-0">
        <div className="pb-4 pr-4 md:pb-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
            Gols na Edição
          </span>
          <div className="font-serif tabular-nums mt-1 text-[36px] font-medium leading-none text-[#141413]">
            {detail.totalGoals}
          </div>
          <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
            {formatDecimal(detail.avgGoalsPerMatch, 2)}/jogo
            {detail.highestScoringRound &&
              ` · Pico R${detail.highestScoringRound.round} (${detail.highestScoringRound.goals}g)`}
          </p>
        </div>

        <div className="pb-4 pl-4 md:px-5 md:pb-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
            Cartões na Edição
          </span>
          {detail.hasCardData ? (
            <>
              <div className="font-mono tabular-nums mt-2 flex items-center gap-3 text-[18px] font-semibold text-[#141413]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-2.5 rounded-[1px] bg-[#EAB308]" />
                  {detail.totalYellowCards.toLocaleString("pt-BR")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-2.5 rounded-[1px] bg-[#DC2626]" />
                  {detail.totalRedCards}
                </span>
              </div>
              <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
                {formatDecimal(detail.avgYellowPerMatch, 1)} CA ·{" "}
                {formatDecimal(detail.avgRedPerMatch, 2)} CV / jogo
              </p>
            </>
          ) : (
            <p className="font-mono mt-3 text-[12px] text-[#8A877F]">
              Sem súmula eletrônica
            </p>
          )}
        </div>

        <div className="pb-4 pl-4 md:px-5 md:pb-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
            Vice-Campeão
          </span>
          <div className="mt-1.5 flex items-center gap-2">
            {runnerTeam && <ClubBadge team={runnerTeam} size="sm" />}
            <span className="text-[18px] font-semibold text-[#141413]">
              {runnerTeam?.shortName}
            </span>
          </div>
          <p className="font-mono tabular-nums mt-2 text-[11.5px] text-[#66645E]">
            {detail.runnerUp.points} pts (diferença de{" "}
            {detail.champion.points - detail.runnerUp.points} pts)
          </p>
        </div>

        <div className="pt-4 pr-4 md:px-5 md:pt-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
            Distribuição de Resultados
          </span>
          <div className="font-mono tabular-nums mt-2 flex items-center justify-between text-[12px] font-semibold">
            <span className="text-[#146C43]">C {formatDecimal(detail.homeWinPct, 0)}%</span>
            <span className="text-[#66645E]">E {formatDecimal(detail.drawPct, 0)}%</span>
            <span className="text-[#B91C1C]">F {formatDecimal(detail.awayWinPct, 0)}%</span>
          </div>
          <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-xs bg-[#EFECE5]">
            <div className="bg-[#146C43]" style={{ width: `${detail.homeWinPct}%` }} />
            <div className="bg-[#C7C3B8]" style={{ width: `${detail.drawPct}%` }} />
            <div className="bg-[#B91C1C]" style={{ width: `${detail.awayWinPct}%` }} />
          </div>
          <p className="font-mono tabular-nums mt-1.5 text-[11px] text-[#8A877F]">
            {detail.homeWins}M · {detail.draws}E · {detail.awayWins}V
          </p>
        </div>

        <div className="pt-4 pl-4 md:pl-5 md:pt-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
            Maior Goleada
          </span>
          {detail.biggestWin && (
            <>
              <div className="font-mono tabular-nums mt-1.5 text-[14px] font-semibold text-[#141413]">
                {TEAMS_BY_ID[detail.biggestWin.home]?.shortName} {detail.biggestWin.homeGoals}–
                {detail.biggestWin.awayGoals} {TEAMS_BY_ID[detail.biggestWin.away]?.shortName}
              </div>
              <p className="font-mono mt-1.5 text-[11px] text-[#66645E]">
                Rodada {detail.biggestWin.round} · {formatDateBR(detail.biggestWin.date)}
              </p>
            </>
          )}
        </div>
      </section>

      {/* Season Awards Grid */}
      <section className="space-y-3 border-b border-[#E6E3DB] pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
          Destaques da Temporada
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {awards.map((a) => (
            <div
              key={a.label}
              className="rounded-xl border border-[#E6E3DB] bg-white p-4 transition-colors hover:border-[#C7C3B8]"
            >
              <span
                className={cn(
                  "font-mono text-[10px] uppercase tracking-[0.06em]",
                  a.tone === "negative" ? "text-[#B91C1C]" : "text-[#8A877F]"
                )}
              >
                {a.label}
              </span>
              {a.team && (
                <Link
                  href={`/times/${a.team.id}?divisao=${competition.id}`}
                  className="group mt-2 flex items-center gap-2.5"
                >
                  <ClubBadge team={a.team} size="sm" />
                  <div>
                    <p className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                      {a.team.shortName}
                    </p>
                    <p className="font-mono tabular-nums text-[11.5px] text-[#66645E]">{a.value}</p>
                  </div>
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Leaders Round-by-Round */}
      <section className="space-y-4 border-b border-[#E6E3DB] pb-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A877F]">
            Liderança ao longo das 38 rodadas
          </p>
          <h2 className="font-serif mt-0.5 text-[24px] font-medium tracking-[-0.02em] text-[#141413]">
            Quem liderou cada rodada
          </h2>
        </div>

        {/* Leader Count Summary */}
        <div className="flex flex-wrap gap-2">
          {detail.leaderCounts.map((lc) => {
            const t = TEAMS_BY_ID[lc.teamId];
            if (!t) return null;
            return (
              <Link
                key={lc.teamId}
                href={`/times/${t.id}?divisao=${competition.id}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#E6E3DB] bg-white px-3 py-1.5 text-[12.5px] transition-colors hover:border-[#141413]"
              >
                <ClubBadge team={t} size="xs" />
                <span className="font-medium text-[#141413]">{t.shortName}</span>
                <span className="font-mono tabular-nums text-[11.5px] text-[#66645E]">
                  {lc.rounds} {lc.rounds === 1 ? "rodada" : "rodadas"}
                </span>
              </Link>
            );
          })}
        </div>

        {/* 38-Round Leader Strip (2 clean rows of 19 on desktop) */}
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 md:grid-cols-[repeat(13,minmax(0,1fr))] lg:grid-cols-[repeat(19,minmax(0,1fr))]">
          {detail.leadersByRound
            .filter((item) => item.round <= (season.regularRounds ?? season.totalRounds))
            .map((item) => {
              const t = TEAMS_BY_ID[item.teamId];
              if (!t) return null;
              return (
                <Link
                  key={item.round}
                  href={`/?divisao=${competition.id}&ano=${year}&rodada=${item.round}`}
                  title={`Rodada ${item.round}: ${t.name} (${item.points} pts)`}
                  className="group flex flex-col items-center gap-1 rounded-md border border-[#E6E3DB] bg-white py-2 transition-colors hover:border-[#141413]"
                >
                  <span className="font-mono text-[9.5px] text-[#8A877F]">R{item.round}</span>
                  <ClubBadge team={t} size="xs" />
                </Link>
              );
            })}
        </div>
      </section>

      {/* G4 & Z4 Summary */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-[#E6E3DB] bg-white p-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.07em] text-[#146C43]">
            {competition.id === "serie-b" ? "Acesso à Série A (G4)" : "G4 da Edição"}
          </h3>
          <div className="mt-3 divide-y divide-[#EFECE5]">
            {detail.topFour.map((r) => {
              const t = TEAMS_BY_ID[r.teamId];
              if (!t) return null;
              return (
                <Link
                  key={r.teamId}
                  href={`/times/${t.id}?divisao=${competition.id}`}
                  className="flex items-center justify-between py-2 text-[13px] hover:text-[#146C43]"
                >
                  <span className="flex items-center gap-2 font-medium text-[#141413]">
                    <span className="font-mono w-5 text-[12px] text-[#8A877F]">{r.position}º</span>
                    <ClubBadge team={t} size="xs" />
                    <span>{t.name}</span>
                    {r.clinch && <ClinchBadge clinch={r.clinch} compact />}
                  </span>
                  <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                    {r.points} pts
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[#E6E3DB] bg-white p-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.07em] text-[#B91C1C]">
            Rebaixados (Z4)
          </h3>
          <div className="mt-3 divide-y divide-[#EFECE5]">
            {detail.relegated.map((r) => {
              const t = TEAMS_BY_ID[r.teamId];
              if (!t) return null;
              return (
                <Link
                  key={r.teamId}
                  href={`/times/${t.id}?divisao=${competition.id}`}
                  className="flex items-center justify-between py-2 text-[13px] hover:text-[#B91C1C]"
                >
                  <span className="flex items-center gap-2 font-medium text-[#141413]">
                    <span className="font-mono w-5 text-[12px] text-[#8A877F]">{r.position}º</span>
                    <ClubBadge team={t} size="xs" />
                    <span>{t.name}</span>
                    {r.clinch && <ClinchBadge clinch={r.clinch} compact />}
                  </span>
                  <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#66645E]">
                    {r.points} pts
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </motion.div>
  );
}

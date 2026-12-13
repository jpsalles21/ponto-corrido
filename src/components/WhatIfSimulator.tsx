"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LayoutGroup, motion } from "framer-motion";
import { RotateCcw, Sparkles } from "lucide-react";
import {
  getAvailableYears,
  getCompetition,
  getCompetitions,
  getSeason,
  TEAMS_BY_ID,
} from "@/lib/data-loader";
import { computeStandings } from "@/lib/standings";
import type { SeasonData, ZoneType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";
import { RoundSelector } from "./RoundSelector";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";

interface ScoreOverride {
  homeGoals: number;
  awayGoals: number;
}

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

const VIEW_SCOPE_OPTIONS: SegmentedOption<"final" | "current">[] = [
  { value: "final", label: "Classificação final" },
  { value: "current", label: "Até esta rodada" },
];

function matchKey(round: number, home: string, away: string) {
  return `${round}:${home}:${away}`;
}

export function WhatIfSimulator() {
  const competitions = useMemo(() => getCompetitions(), []);
  const [competitionId, setCompetitionId] = useState<string>("serie-a");
  const years = useMemo(() => getAvailableYears(competitionId), [competitionId]);

  const [year, setYear] = useState<number>(2023);
  const [round, setRound] = useState<number>(38);
  const [viewScope, setViewScope] = useState<"final" | "current">("final");
  const [overrides, setOverrides] = useState<Record<string, ScoreOverride>>({});

  const competition = useMemo(() => getCompetition(competitionId), [competitionId]);
  const realSeason = useMemo(() => getSeason(year, competitionId), [year, competitionId]);
  const regularRounds = realSeason?.regularRounds ?? realSeason?.totalRounds ?? 38;

  // Reset overrides when changing competition or season
  useEffect(() => {
    setOverrides({});
    setRound(regularRounds);
  }, [competitionId, year, regularRounds]);

  // Build simulated season by applying user overrides on top of real matches
  const simulatedSeason: SeasonData | undefined = useMemo(() => {
    if (!realSeason) return undefined;
    if (Object.keys(overrides).length === 0) return realSeason;
    return {
      ...realSeason,
      rounds: realSeason.rounds.map((r) => ({
        ...r,
        matches: r.matches.map((m) => {
          const k = matchKey(r.round, m.home, m.away);
          const ov = overrides[k];
          if (!ov) return m;
          return {
            ...m,
            homeGoals: ov.homeGoals,
            awayGoals: ov.awayGoals,
            doubleWO: false,
          };
        }),
      })),
    };
  }, [realSeason, overrides]);

  const tableRound = viewScope === "final" ? regularRounds : round;

  const realStandings = useMemo(
    () => (realSeason ? computeStandings(realSeason, tableRound, "cumulative") : []),
    [realSeason, tableRound]
  );

  const simStandings = useMemo(
    () => (simulatedSeason ? computeStandings(simulatedSeason, tableRound, "cumulative") : []),
    [simulatedSeason, tableRound]
  );

  const realByTeam = useMemo(() => {
    const map = new Map<string, { position: number; points: number }>();
    for (const r of realStandings) {
      map.set(r.teamId, { position: r.position, points: r.points });
    }
    return map;
  }, [realStandings]);

  const currentRoundMatches = useMemo(() => {
    if (!realSeason) return [];
    const rObj = realSeason.rounds.find((r) => r.round === round);
    if (!rObj) return [];
    return [...rObj.matches].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  }, [realSeason, round]);

  const editedCount = Object.keys(overrides).length;

  const editedRounds = useMemo(() => {
    const map = new Map<number, number>();
    for (const k of Object.keys(overrides)) {
      const r = Number(k.split(":")[0]);
      map.set(r, (map.get(r) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [overrides]);

  const divisionOptions: SegmentedOption<string>[] = useMemo(
    () => competitions.map((c) => ({ value: c.id, label: c.shortName })),
    [competitions]
  );

  const yearOptions = useMemo(
    () => [...years].reverse().map((y) => ({ value: y, label: String(y) })),
    [years]
  );

  const updateScore = (
    rNum: number,
    home: string,
    away: string,
    realHome: number,
    realAway: number,
    nextHome: number,
    nextAway: number
  ) => {
    const clampedH = Math.max(0, Math.min(20, Number.isNaN(nextHome) ? 0 : nextHome));
    const clampedA = Math.max(0, Math.min(20, Number.isNaN(nextAway) ? 0 : nextAway));
    const key = matchKey(rNum, home, away);
    setOverrides((prev) => {
      if (clampedH === realHome && clampedA === realAway) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: { homeGoals: clampedH, awayGoals: clampedA } };
    });
  };

  const resetMatch = (rNum: number, home: string, away: string) => {
    const key = matchKey(rNum, home, away);
    setOverrides((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const realLeader = realStandings[0];
  const simLeader = simStandings[0];
  const leaderChanged =
    editedCount > 0 && realLeader && simLeader && realLeader.teamId !== simLeader.teamId;

  if (!realSeason) return null;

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
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
              Simulador Histórico · {competition?.shortName} {year}
            </p>
            <h1 className="font-serif mt-1 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[40px]">
              E Se?{" "}
              <span className="italic text-[#66645E]">
                {competition?.shortName} {year}
              </span>
            </h1>
            <p className="mt-1.5 text-[13px] text-[#66645E]">
              Altere qualquer placar de qualquer rodada e veja como a classificação mudaria em
              tempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <SegmentedControl
              options={divisionOptions}
              value={competitionId}
              onChange={setCompetitionId}
              layoutId="whatif-div-pill"
              size="md"
            />

            <CustomSelect
              options={yearOptions}
              value={year}
              onChange={setYear}
              ariaLabel="Selecionar temporada"
              align="right"
              triggerClassName="font-mono tabular-nums min-w-[90px] font-semibold"
              menuClassName="min-w-[110px]"
            />
          </div>
        </div>
      </section>

      {/* Round Selector + Scope Toggle */}
      <section className="space-y-3 border-b border-[#E6E3DB] pb-5">
        <RoundSelector
          round={round}
          totalRounds={regularRounds}
          onChange={setRound}
          subtitle={`Editando jogos da ${round}ª rodada`}
          rightSlot={
            <SegmentedControl
              options={VIEW_SCOPE_OPTIONS}
              value={viewScope}
              onChange={setViewScope}
              layoutId="whatif-scope-pill"
            />
          }
        />

        {/* Simulation Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E3DB] bg-white px-4 py-2.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                editedCount > 0 ? "text-[#146C43]" : "text-[#8A877F]"
              )}
            />
            {editedCount === 0 ? (
              <span className="text-[#66645E]">
                Nenhuma alteração ainda — os jogos abaixo estão com os placares reais.
              </span>
            ) : (
              <>
                <span className="font-medium text-[#141413]">
                  {editedCount} {editedCount === 1 ? "jogo alterado" : "jogos alterados"}:
                </span>
                {editedRounds.map(([rNum, cnt]) => (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => setRound(rNum)}
                    className={cn(
                      "font-mono cursor-pointer rounded-[4px] border px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                      rNum === round
                        ? "border-[#146C43] bg-[#146C43]/12 text-[#146C43]"
                        : "border-[#E6E3DB] bg-[#FAF9F6] text-[#66645E] hover:border-[#141413] hover:text-[#141413]"
                    )}
                  >
                    R{String(rNum).padStart(2, "0")} ({cnt})
                  </button>
                ))}
              </>
            )}
          </div>

          {editedCount > 0 && (
            <button
              type="button"
              onClick={() => setOverrides({})}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DB] bg-[#FAF9F6] px-2.5 py-1 text-[11.5px] font-medium text-[#141413] transition-colors hover:border-[#141413]"
            >
              <RotateCcw className="h-3 w-3" />
              Restaurar tudo
            </button>
          )}
        </div>

        {/* New Simulated Leader Callout */}
        {leaderChanged && (
          <div className="flex items-center gap-3 rounded-lg border border-[#B47B00]/35 bg-[#FEF3C7]/45 px-4 py-2.5 text-[13px] text-[#141413]">
            <ClubBadge team={TEAMS_BY_ID[simLeader.teamId]} size="sm" />
            <span>
              <strong>
                {viewScope === "final" ? "Novo campeão simulado:" : "Novo líder simulado:"}
              </strong>{" "}
              {TEAMS_BY_ID[simLeader.teamId]?.name} ({simLeader.points} pts) — no campeonato real
              era {TEAMS_BY_ID[realLeader.teamId]?.shortName} ({realLeader.points} pts).
            </span>
          </div>
        )}
      </section>

      {/* Main Split: Simulated Standings (Left) + Editable Matchday (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Simulated Standings Table */}
        <section className="lg:col-span-7">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="font-serif text-[21px] font-medium text-[#141413]">
              {viewScope === "final"
                ? `Tabela final simulada (${regularRounds}ª)`
                : `Tabela simulada até a ${round}ª rodada`}
            </h2>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8A877F]">
              Δ = vs realidade
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#E6E3DB] bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#66645E] sm:text-[10.5px] sm:tracking-[0.06em]">
                  <th className="w-8 py-2.5 pl-3 pr-1 sm:w-10 sm:pl-4">#</th>
                  <th className="w-8 px-1 py-2.5 text-center sm:w-10">Δ</th>
                  <th className="px-1.5 py-2.5 sm:px-2">Clube</th>
                  <th className="px-1.5 py-2.5 text-right font-semibold text-[#141413] sm:px-2">Pts</th>
                  <th className="px-1.5 py-2.5 text-right sm:px-2">V</th>
                  <th className="hidden px-2 py-2.5 text-right sm:table-cell">E</th>
                  <th className="hidden px-2 py-2.5 text-right sm:table-cell">D</th>
                  <th className="py-2.5 pl-1.5 pr-3 text-right sm:pl-2 sm:pr-4">SG</th>
                </tr>
              </thead>
              <LayoutGroup id={`whatif-table-${competitionId}-${year}`}>
                <tbody className="divide-y divide-[#EFECE5] text-[12.5px] sm:text-[13.5px]">
                  {simStandings.map((row) => {
                    const team = TEAMS_BY_ID[row.teamId];
                    if (!team) return null;
                    const real = realByTeam.get(row.teamId);
                    const posDiff = real ? real.position - row.position : 0;
                    const ptsDiff = real ? row.points - real.points : 0;

                    return (
                      <motion.tr
                        key={row.teamId}
                        layout="position"
                        transition={{
                          layout: { type: "spring", stiffness: 360, damping: 34, mass: 0.9 },
                        }}
                        className={cn(
                          "bg-white transition-colors hover:bg-[#F7F6F2]",
                          posDiff !== 0 && "bg-[#146C43]/[0.04]"
                        )}
                      >
                        <td className="relative py-2.5 pl-3 pr-1 sm:pl-4">
                          <span
                            className={cn(
                              "absolute bottom-0 left-0 top-0 w-[3px]",
                              ZONE_BAR[row.zone]
                            )}
                          />
                          <span className="font-mono tabular-nums text-[12px] text-[#66645E] sm:text-[12.5px]">
                            {row.position}
                          </span>
                        </td>

                        <td className="font-mono tabular-nums px-1 py-2.5 text-center text-[11px] font-semibold">
                          {posDiff > 0 ? (
                            <span className="text-[#146C43]">+{posDiff}</span>
                          ) : posDiff < 0 ? (
                            <span className="text-[#B91C1C]">{posDiff}</span>
                          ) : (
                            <span className="font-normal text-[#D4D0C5]">–</span>
                          )}
                        </td>

                        <td className="px-1.5 py-2.5 sm:px-2">
                          <Link
                            href={`/times/${row.teamId}?divisao=${competitionId}`}
                            className="inline-flex max-w-[120px] items-center gap-2 font-medium text-[#141413] hover:text-[#146C43] sm:max-w-none sm:gap-2.5"
                          >
                            <ClubBadge team={team} size="xs" className="sm:hidden" />
                            <ClubBadge team={team} size="sm" className="hidden sm:inline-flex" />
                            <span className="truncate">{team.shortName}</span>
                          </Link>
                        </td>

                        <td className="font-mono tabular-nums px-1.5 py-2.5 text-right sm:px-2">
                          <span className="font-semibold text-[#141413]">{row.points}</span>
                          {ptsDiff !== 0 && (
                            <span
                              className={cn(
                                "ml-1 text-[10px] font-semibold sm:text-[10.5px]",
                                ptsDiff > 0 ? "text-[#146C43]" : "text-[#B91C1C]"
                              )}
                            >
                              ({ptsDiff > 0 ? `+${ptsDiff}` : ptsDiff})
                            </span>
                          )}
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
                        <td
                          className={cn(
                            "font-mono tabular-nums py-2.5 pl-1.5 pr-3 text-right text-[12px] font-medium sm:pl-2 sm:pr-4 sm:text-[12.5px]",
                            row.goalDiff > 0
                              ? "text-[#146C43]"
                              : row.goalDiff < 0
                              ? "text-[#B91C1C]"
                              : "text-[#66645E]"
                          )}
                        >
                          {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </LayoutGroup>
            </table>
          </div>
        </section>

        {/* Editable Fixtures Column */}
        <aside className="lg:col-span-5">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="font-serif text-[21px] font-medium text-[#141413]">
              Editar jogos · {round}ª rodada
            </h2>
            <span className="font-mono text-[11px] text-[#8A877F]">
              {currentRoundMatches.length} partidas
            </span>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E6E3DB] bg-white divide-y divide-[#EFECE5]">
            {currentRoundMatches.map((m, idx) => {
              const home = TEAMS_BY_ID[m.home];
              const away = TEAMS_BY_ID[m.away];
              if (!home || !away) return null;

              const key = matchKey(round, m.home, m.away);
              const ov = overrides[key];
              const curH = ov ? ov.homeGoals : m.homeGoals;
              const curA = ov ? ov.awayGoals : m.awayGoals;
              const isEdited = Boolean(ov);

              return (
                <div
                  key={`${m.home}-${m.away}-${idx}`}
                  className={cn(
                    "px-4 py-3 transition-colors",
                    isEdited ? "bg-[#146C43]/[0.06]" : "hover:bg-[#FAF9F6]"
                  )}
                >
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                    {/* Home */}
                    <div
                      title={home.name}
                      className="flex items-center justify-end gap-2"
                    >
                      <span className="font-mono text-[13.5px] font-semibold tracking-[0.04em] text-[#141413]">
                        {home.code}
                      </span>
                      <ClubBadge team={home} size="sm" />
                    </div>

                    {/* Editable Score Inputs */}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        aria-label={`Gols ${home.name}`}
                        value={curH}
                        onChange={(e) =>
                          updateScore(
                            round,
                            m.home,
                            m.away,
                            m.homeGoals,
                            m.awayGoals,
                            Number(e.target.value),
                            curA
                          )
                        }
                        className={cn(
                          "font-mono tabular-nums h-9 w-11 rounded-md border bg-[#FAF9F6] text-center text-[16px] font-bold text-[#141413] outline-none transition-colors focus:border-[#141413] focus:bg-white",
                          isEdited ? "border-[#146C43]" : "border-[#E6E3DB]"
                        )}
                      />
                      <span className="font-mono text-[12px] text-[#B0ACA2]">×</span>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        aria-label={`Gols ${away.name}`}
                        value={curA}
                        onChange={(e) =>
                          updateScore(
                            round,
                            m.home,
                            m.away,
                            m.homeGoals,
                            m.awayGoals,
                            curH,
                            Number(e.target.value)
                          )
                        }
                        className={cn(
                          "font-mono tabular-nums h-9 w-11 rounded-md border bg-[#FAF9F6] text-center text-[16px] font-bold text-[#141413] outline-none transition-colors focus:border-[#141413] focus:bg-white",
                          isEdited ? "border-[#146C43]" : "border-[#E6E3DB]"
                        )}
                      />
                    </div>

                    {/* Away */}
                    <div
                      title={away.name}
                      className="flex items-center justify-start gap-2"
                    >
                      <ClubBadge team={away} size="sm" />
                      <span className="font-mono text-[13.5px] font-semibold tracking-[0.04em] text-[#141413]">
                        {away.code}
                      </span>
                    </div>
                  </div>

                  {isEdited && (
                    <div className="mt-2 flex items-center justify-center gap-2 font-mono text-[10.5px]">
                      <span className="text-[#146C43]">
                        Real: {m.homeGoals} × {m.awayGoals}
                      </span>
                      <button
                        type="button"
                        onClick={() => resetMatch(round, m.home, m.away)}
                        className="cursor-pointer text-[#66645E] underline hover:text-[#141413]"
                      >
                        restaurar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

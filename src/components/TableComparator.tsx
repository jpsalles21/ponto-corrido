"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LayoutGroup, motion } from "framer-motion";
import { ArrowLeftRight, Link2, Link2Off, X } from "lucide-react";
import {
  getAvailableYears,
  getCompetition,
  getCompetitions,
  getSeason,
  TEAMS,
  TEAMS_BY_ID,
} from "@/lib/data-loader";
import { computeStandings } from "@/lib/standings";
import type { StandingRow, ZoneType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";
import { RoundSelector } from "./RoundSelector";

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

function CompactStandingTable({
  id,
  competitionId,
  year,
  round,
  rows,
  highlightTeamId,
}: {
  id: string;
  competitionId: string;
  year: number;
  round: number;
  rows: StandingRow[];
  highlightTeamId: string;
}) {
  const comp = getCompetition(competitionId);

  return (
    <div className="overflow-hidden rounded-lg border border-[#E6E3DB] bg-white">
      <div className="flex items-center justify-between border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-2.5">
        <div className="flex items-center gap-2">
          {comp?.logo && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={comp.logo} alt="" className="h-4.5 w-4.5 object-contain" />
          )}
          <span className="font-serif text-[17px] font-medium text-[#141413]">
            {comp?.shortName} <span className="tabular-nums italic">{year}</span>
          </span>
        </div>
        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#66645E]">
          Rodada {String(round).padStart(2, "0")}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#EFECE5] font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#8A877F]">
              <th className="w-8 py-2.5 pl-3 pr-1 sm:w-10 sm:pl-4">#</th>
              <th className="px-1.5 py-2.5 sm:px-2">Clube</th>
              <th className="px-1.5 py-2.5 text-right font-semibold text-[#141413] sm:px-2">Pts</th>
              <th className="px-1.5 py-2.5 text-right sm:px-2">V</th>
              <th className="hidden px-2 py-2.5 text-right sm:table-cell">E</th>
              <th className="hidden px-2 py-2.5 text-right sm:table-cell">D</th>
              <th className="py-2.5 pl-1.5 pr-3 text-right sm:pl-2 sm:pr-4">SG</th>
            </tr>
          </thead>
          <LayoutGroup id={`compare-${id}-${competitionId}-${year}`}>
            <tbody className="divide-y divide-[#EFECE5] text-[12.5px]">
              {rows.map((row) => {
                const team = TEAMS_BY_ID[row.teamId];
                if (!team) return null;
                const isFocus = highlightTeamId !== "NONE" && highlightTeamId === row.teamId;
                const isDimmed = highlightTeamId !== "NONE" && !isFocus;

                return (
                  <motion.tr
                    key={row.teamId}
                    layout="position"
                    transition={{
                      layout: { type: "spring", stiffness: 360, damping: 34, mass: 0.9 },
                    }}
                    className={cn(
                      "bg-white transition-colors hover:bg-[#F7F6F2]",
                      isFocus && "bg-[#146C43]/[0.09] hover:bg-[#146C43]/[0.12]",
                      isDimmed && "opacity-45"
                    )}
                  >
                    <td className="relative py-2 pl-3 pr-1 sm:py-2.5 sm:pl-4">
                      <span
                        className={cn(
                          "absolute bottom-0 left-0 top-0 w-[3px]",
                          ZONE_BAR[row.zone]
                        )}
                      />
                      <span className="font-mono tabular-nums text-[11.5px] text-[#66645E]">
                        {row.position}
                      </span>
                    </td>
                    <td className="px-1.5 py-2 sm:px-2 sm:py-2.5">
                      <Link
                        href={`/times/${row.teamId}?divisao=${competitionId}`}
                        className="inline-flex max-w-[140px] items-center gap-2 font-medium text-[#141413] hover:text-[#146C43] sm:max-w-none"
                      >
                        <ClubBadge team={team} size="xs" />
                        <span className={cn("truncate", isFocus && "font-semibold")}>
                          {team.shortName}
                        </span>
                      </Link>
                    </td>
                    <td className="font-mono tabular-nums px-1.5 py-2 text-right font-semibold text-[#141413] sm:px-2 sm:py-2.5">
                      {row.points}
                    </td>
                    <td className="font-mono tabular-nums px-1.5 py-2 text-right text-[11.5px] text-[#66645E] sm:px-2 sm:py-2.5">
                      {row.wins}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[11.5px] text-[#66645E] sm:table-cell">
                      {row.draws}
                    </td>
                    <td className="font-mono tabular-nums hidden px-2 py-2.5 text-right text-[11.5px] text-[#66645E] sm:table-cell">
                      {row.losses}
                    </td>
                    <td
                      className={cn(
                        "font-mono tabular-nums py-2 pl-1.5 pr-3 text-right text-[11.5px] font-medium sm:py-2.5 sm:pl-2 sm:pr-4",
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
    </div>
  );
}

export function TableComparator() {
  const searchParams = useSearchParams();
  const competitions = useMemo(() => getCompetitions(), []);
  const years = useMemo(() => getAvailableYears("serie-a"), []);

  const [divA, setDivA] = useState<string>(searchParams.get("divA") || "serie-a");
  const [anoA, setAnoA] = useState<number>(() => {
    const p = Number(searchParams.get("anoA"));
    return years.includes(p) ? p : 2023;
  });
  const [divB, setDivB] = useState<string>(searchParams.get("divB") || "serie-a");
  const [anoB, setAnoB] = useState<number>(() => {
    const p = Number(searchParams.get("anoB"));
    return years.includes(p) ? p : 2020;
  });

  const initialRound = useMemo(() => {
    const p = Number(searchParams.get("rodada"));
    return p >= 1 && p <= 38 ? p : 23;
  }, [searchParams]);

  const [syncRounds, setSyncRounds] = useState<boolean>(true);
  const [roundA, setRoundA] = useState<number>(initialRound);
  const [roundB, setRoundB] = useState<number>(initialRound);
  const [highlightTeamId, setHighlightTeamId] = useState<string>("NONE");

  const seasonA = useMemo(() => getSeason(anoA, divA), [anoA, divA]);
  const seasonB = useMemo(() => getSeason(anoB, divB), [anoB, divB]);

  const rowsA = useMemo(
    () => (seasonA ? computeStandings(seasonA, roundA, "cumulative") : []),
    [seasonA, roundA]
  );
  const rowsB = useMemo(
    () => (seasonB ? computeStandings(seasonB, roundB, "cumulative") : []),
    [seasonB, roundB]
  );

  const compOptions = useMemo(
    () =>
      competitions.map((c) => ({
        value: c.id,
        label: c.shortName,
        iconUrl: c.logo,
      })),
    [competitions]
  );

  const yearOptions = useMemo(
    () => [...years].reverse().map((y) => ({ value: y, label: String(y) })),
    [years]
  );

  const teamOptions = useMemo(
    () => [
      { value: "NONE", label: "Destacar clube (opcional)" },
      ...TEAMS.map((t) => ({
        value: t.id,
        label: t.name,
        sublabel: t.state,
        iconUrl: t.logo,
      })),
    ],
    []
  );

  const focusRowA = useMemo(
    () => (highlightTeamId !== "NONE" ? rowsA.find((r) => r.teamId === highlightTeamId) : null),
    [rowsA, highlightTeamId]
  );
  const focusRowB = useMemo(
    () => (highlightTeamId !== "NONE" ? rowsB.find((r) => r.teamId === highlightTeamId) : null),
    [rowsB, highlightTeamId]
  );
  const focusTeam = highlightTeamId !== "NONE" ? TEAMS_BY_ID[highlightTeamId] : null;

  const handleRoundAChange = (r: number) => {
    setRoundA(r);
    if (syncRounds) setRoundB(r);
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
        <div className="h-[3px] w-full bg-[#141413]" />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
              Comparativo Lado a Lado
            </p>
            <h1 className="font-serif mt-1 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[40px]">
              Comparar Tabelas
            </h1>
            <p className="mt-1 text-[13px] text-[#66645E]">
              Cruze duas edições ou divisões na mesma rodada — ou em rodadas diferentes.
            </p>
          </div>

          {/* Highlight Club Selector */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <CustomSelect
              options={teamOptions}
              value={highlightTeamId}
              onChange={setHighlightTeamId}
              ariaLabel="Destacar clube na comparação"
              searchable
              searchPlaceholder="Buscar clube..."
              align="right"
              triggerClassName="min-w-[200px]"
              menuClassName="w-[240px]"
            />
            {highlightTeamId !== "NONE" && (
              <button
                type="button"
                onClick={() => setHighlightTeamId("NONE")}
                aria-label="Limpar destaque"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-white text-[#66645E] hover:border-[#141413] hover:text-[#141413]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Controls Bar for Table A & Table B */}
      <section className="space-y-4 rounded-lg border border-[#E6E3DB] bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
          {/* Table A Picker */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8A877F]">
              Tabela A
            </span>
            <CustomSelect
              options={compOptions}
              value={divA}
              onChange={setDivA}
              ariaLabel="Divisão A"
              compact
            />
            <CustomSelect
              options={yearOptions}
              value={anoA}
              onChange={setAnoA}
              ariaLabel="Ano A"
              compact
              triggerClassName="font-mono tabular-nums font-semibold"
              menuClassName="min-w-[96px]"
            />
          </div>

          {/* Sync Rounds + Swap A/B */}
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDivA(divB);
                setDivB(divA);
                setAnoA(anoB);
                setAnoB(anoA);
                setRoundA(roundB);
                setRoundB(roundA);
              }}
              title="Inverter Tabela A e Tabela B"
              aria-label="Inverter Tabela A e Tabela B"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-[#FAF9F6] text-[#66645E] transition-colors hover:border-[#141413] hover:text-[#141413]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !syncRounds;
                setSyncRounds(next);
                if (next) setRoundB(roundA);
              }}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3 text-[12px] font-medium transition-colors",
                syncRounds
                  ? "border-[#141413] bg-[#141413] text-[#FAF9F6]"
                  : "border-[#E6E3DB] bg-[#FAF9F6] text-[#66645E] hover:border-[#141413] hover:text-[#141413]"
              )}
            >
              {syncRounds ? <Link2 className="h-3.5 w-3.5" /> : <Link2Off className="h-3.5 w-3.5" />}
              {syncRounds ? "Rodadas sincronizadas" : "Rodadas independentes"}
            </button>
          </div>

          {/* Table B Picker */}
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8A877F]">
              Tabela B
            </span>
            <CustomSelect
              options={compOptions}
              value={divB}
              onChange={setDivB}
              ariaLabel="Divisão B"
              align="right"
              compact
            />
            <CustomSelect
              options={yearOptions}
              value={anoB}
              onChange={setAnoB}
              ariaLabel="Ano B"
              align="right"
              compact
              triggerClassName="font-mono tabular-nums font-semibold"
              menuClassName="min-w-[96px]"
            />
          </div>
        </div>

        {/* Round Selector(s) */}
        <div className="border-t border-[#EFECE5] pt-4">
          {syncRounds ? (
            <RoundSelector
              round={roundA}
              totalRounds={Math.max(seasonA?.totalRounds ?? 38, seasonB?.totalRounds ?? 38)}
              onChange={handleRoundAChange}
              subtitle="Ambas as tabelas sincronizadas na mesma rodada"
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <p className="font-mono mb-2 text-[10.5px] uppercase tracking-[0.07em] text-[#8A877F]">
                  Rodada da Tabela A ({anoA})
                </p>
                <RoundSelector
                  round={Math.min(roundA, seasonA?.totalRounds ?? 38)}
                  totalRounds={seasonA?.totalRounds ?? 38}
                  onChange={setRoundA}
                />
              </div>
              <div className="border-t border-[#EFECE5] pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="font-mono mb-2 text-[10.5px] uppercase tracking-[0.07em] text-[#8A877F]">
                  Rodada da Tabela B ({anoB})
                </p>
                <RoundSelector
                  round={Math.min(roundB, seasonB?.totalRounds ?? 38)}
                  totalRounds={seasonB?.totalRounds ?? 38}
                  onChange={setRoundB}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Highlighted Club Comparison Banner */}
      {focusTeam && (
        <section className="flex flex-col gap-3 rounded-lg border border-[#146C43]/30 bg-[#146C43]/[0.05] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <ClubBadge team={focusTeam} size="sm" />
            <span className="text-[14px] font-semibold text-[#141413]">{focusTeam.name}</span>
          </div>
          <div className="font-mono tabular-nums flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px]">
            <span>
              <strong className="text-[#141413]">{anoA} (R{roundA}):</strong>{" "}
              {focusRowA ? `${focusRowA.position}º · ${focusRowA.points} pts` : "não participou"}
            </span>
            <span className="text-[#C7C3B8]">vs</span>
            <span>
              <strong className="text-[#141413]">{anoB} (R{roundB}):</strong>{" "}
              {focusRowB ? `${focusRowB.position}º · ${focusRowB.points} pts` : "não participou"}
            </span>
            {focusRowA && focusRowB && (
              <span
                className={cn(
                  "font-semibold",
                  focusRowA.points - focusRowB.points >= 0 ? "text-[#146C43]" : "text-[#B91C1C]"
                )}
              >
                ({focusRowA.points - focusRowB.points >= 0 ? "+" : ""}
                {focusRowA.points - focusRowB.points} pts)
              </span>
            )}
          </div>
        </section>
      )}

      {/* Key Cutoff Comparison Strip */}
      {rowsA.length >= 20 && rowsB.length >= 20 && (
        <section className="grid grid-cols-2 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            { label: "Líder (1º)", a: rowsA[0], b: rowsB[0] },
            { label: "Corte G4 (4º)", a: rowsA[3], b: rowsB[3] },
            { label: "Fora do Z4 (16º)", a: rowsA[15], b: rowsB[15] },
            { label: "Zona Z4 (17º)", a: rowsA[16], b: rowsB[16] },
          ].map((m) => {
            const diff = m.a.points - m.b.points;
            return (
              <div key={m.label} className="p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
                  {m.label}
                </span>
                <div className="font-mono tabular-nums mt-1.5 flex items-baseline gap-2">
                  <span className="text-[18px] font-semibold text-[#141413]">{m.a.points}</span>
                  <span className="text-[11px] text-[#8A877F]">vs</span>
                  <span className="text-[18px] font-semibold text-[#66645E]">{m.b.points}</span>
                  <span
                    className={cn(
                      "ml-auto text-[11px] font-semibold",
                      diff > 0 ? "text-[#146C43]" : diff < 0 ? "text-[#B91C1C]" : "text-[#8A877F]"
                    )}
                  >
                    {diff > 0 ? `+${diff}` : diff}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Side-by-Side Tables */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <CompactStandingTable
          id="A"
          competitionId={divA}
          year={anoA}
          round={roundA}
          rows={rowsA}
          highlightTeamId={highlightTeamId}
        />
        <CompactStandingTable
          id="B"
          competitionId={divB}
          year={anoB}
          round={roundB}
          rows={rowsB}
          highlightTeamId={highlightTeamId}
        />
      </div>
    </motion.div>
  );
}

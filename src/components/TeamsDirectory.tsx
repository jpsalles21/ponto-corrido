"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Search, X } from "lucide-react";
import { getCompetitions, getSeasons, TEAMS_BY_ID } from "@/lib/data-loader";
import { computeAllTimeRanking } from "@/lib/standings";
import { formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";
import { StateFlag } from "./StateFlag";

type SortKey = "points" | "seasonsPlayed" | "avgPointsPerSeason" | "goalsFor" | "name";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "points", label: "Pontos totais" },
  { value: "avgPointsPerSeason", label: "Média pts/temp" },
  { value: "seasonsPlayed", label: "Participações" },
  { value: "goalsFor", label: "Gols pró" },
  { value: "name", label: "Ordem alfabética" },
];

export function TeamsDirectory() {
  const competitions = useMemo(() => getCompetitions(), []);
  const [competitionId, setCompetitionId] = useState<string>("serie-a");

  const seasons = useMemo(() => getSeasons(competitionId), [competitionId]);
  const allTime = useMemo(() => computeAllTimeRanking(seasons), [seasons]);

  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("points");

  const divisionOptions: SegmentedOption<string>[] = useMemo(
    () => competitions.map((c) => ({ value: c.id, label: c.shortName })),
    [competitions]
  );

  const stateOptions = useMemo(() => {
    const s = new Set<string>();
    for (const row of allTime) {
      const uf = TEAMS_BY_ID[row.teamId]?.state;
      if (uf) s.add(uf);
    }
    return [
      { value: "ALL", label: "Todos os estados" },
      ...Array.from(s)
        .sort()
        .map((uf) => ({
          value: uf,
          label: uf,
          iconUrl: `/logos/states/${uf}.png`,
        })),
    ];
  }, [allTime]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allTime.filter((row) => {
      const team = TEAMS_BY_ID[row.teamId];
      if (!team) return false;
      if (stateFilter !== "ALL" && team.state !== stateFilter) return false;
      if (q) {
        const match =
          team.name.toLowerCase().includes(q) ||
          team.shortName.toLowerCase().includes(q) ||
          team.code.toLowerCase().includes(q) ||
          team.state.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") {
        const na = TEAMS_BY_ID[a.teamId]?.name ?? a.teamId;
        const nb = TEAMS_BY_ID[b.teamId]?.name ?? b.teamId;
        return na.localeCompare(nb, "pt-BR");
      }
      return b[sortBy] - a[sortBy];
    });
  }, [allTime, query, stateFilter, sortBy]);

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
              Índice de Clubes · {competitionId === "serie-a" ? "Série A" : "Série B"} (2006–2026)
            </p>
            <h1 className="font-serif mt-1 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[40px]">
              {allTime.length} clubes na era dos 20 times
            </h1>
          </div>

          <SegmentedControl
            options={divisionOptions}
            value={competitionId}
            onChange={(val) => {
              setCompetitionId(val);
              setStateFilter("ALL");
            }}
            layoutId="teams-division-pill"
            size="md"
          />
        </div>
      </section>

      {/* Inline Filter Row — Zero Native Selects */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar clube por nome, sigla ou UF..."
            className="h-9 w-full rounded-md border border-[#E6E3DB] bg-white pl-9 pr-8 text-[13px] text-[#141413] placeholder:text-[#9A978F] outline-none transition-colors focus:border-[#141413]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#8A877F] hover:text-[#141413]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            options={stateOptions}
            value={stateFilter}
            onChange={setStateFilter}
            ariaLabel="Filtrar por estado"
            align="right"
          />

          <CustomSelect
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={setSortBy}
            ariaLabel="Ordenar clubes"
            align="right"
          />
        </div>
      </div>

      {/* Hairline Architectural Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#E6E3DB] bg-[#E6E3DB] sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((row) => {
            const team = TEAMS_BY_ID[row.teamId];
            if (!team) return null;

            return (
              <Link
                key={row.teamId}
                href={`/times/${row.teamId}?divisao=${competitionId}`}
                className="group flex flex-col justify-between bg-white p-4 transition-colors duration-150 hover:bg-[#FAF9F6]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ClubBadge team={team} size="md" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#141413] transition-colors group-hover:text-[#146C43]">
                          {team.name}
                        </h2>
                        <StateFlag state={team.state} size="xs" />
                      </div>
                      <p className="font-mono tabular-nums mt-0.5 text-[11.5px] text-[#66645E]">
                        {row.seasonsPlayed}{" "}
                        {row.seasonsPlayed === 1 ? "temporada" : "temporadas"}
                        {row.titles > 0 && (
                          <span className="ml-2 text-[#92400E]">
                            · {row.titles}× campeão
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#C7C3B8] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                </div>

                <div className="font-mono tabular-nums mt-4 grid grid-cols-3 gap-2 border-t border-[#EFECE5] pt-3">
                  <div>
                    <span className="block font-sans text-[10.5px] uppercase tracking-[0.04em] text-[#8A877F]">
                      Pontos
                    </span>
                    <span className="text-[13.5px] font-semibold text-[#141413]">
                      {row.points}
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[10.5px] uppercase tracking-[0.04em] text-[#8A877F]">
                      Gols Pró
                    </span>
                    <span className="text-[13.5px] font-semibold text-[#141413]">
                      {row.goalsFor}
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[10.5px] uppercase tracking-[0.04em] text-[#8A877F]">
                      Pos. Média
                    </span>
                    <span className="text-[13.5px] font-semibold text-[#141413]">
                      {formatDecimal(row.avgPosition, 1)}º
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-[#E6E3DB] bg-white py-14 text-center text-[13.5px] text-[#66645E]">
          Nenhum clube encontrado com esses filtros.
        </div>
      )}
    </motion.div>
  );
}

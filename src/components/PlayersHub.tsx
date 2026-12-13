"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Info, Search, X } from "lucide-react";
import { TEAMS, TEAMS_BY_ID } from "@/lib/data-loader";
import {
  computePlayerHubAnalytics,
  formatMonthYear,
  PLAYERS,
  TOP_SCORERS_SERIE_A,
  TRANSFERS,
} from "@/lib/players-data";
import type { PlayerPosition } from "@/lib/types";
import { cn, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { CustomSelect } from "./CustomSelect";
import { SegmentedControl, type SegmentedOption } from "./SegmentedControl";

type PlayersTab = "records" | "directory" | "transfers";
type TransferFilter = "all" | "compra" | "venda" | "nacional";
type TransferSort = "adjusted" | "nominal" | "eur" | "year";
type PlayerSort = "goals" | "assists" | "ga" | "matches" | "name";

const POS_OPTIONS = [
  { value: "ALL", label: "Todas as posições" },
  { value: "ATA", label: "Atacantes (ATA)" },
  { value: "MEI", label: "Meias (MEI)" },
  { value: "VOL", label: "Volantes (VOL)" },
  { value: "LAT", label: "Laterais (LAT)" },
  { value: "ZAG", label: "Zagueiros (ZAG)" },
  { value: "GOL", label: "Goleiros (GOL)" },
];

const PLAYER_SORT_OPTIONS: { value: PlayerSort; label: string }[] = [
  { value: "goals", label: "Mais gols" },
  { value: "assists", label: "Mais assistências" },
  { value: "ga", label: "Mais participações (G+A)" },
  { value: "matches", label: "Mais jogos" },
  { value: "name", label: "Ordem alfabética" },
];

const TRANSFER_TYPE_OPTIONS: SegmentedOption<TransferFilter>[] = [
  { value: "all", label: "Todas" },
  { value: "compra", label: "Compras" },
  { value: "venda", label: "Vendas" },
  { value: "nacional", label: "Nacionais" },
];

const TRANSFER_SORT_OPTIONS: { value: TransferSort; label: string }[] = [
  { value: "adjusted", label: "Valor corrigido (IPCA)" },
  { value: "nominal", label: "Valor nominal (R$)" },
  { value: "eur", label: "Valor em Euro (€)" },
  { value: "year", label: "Mais recentes" },
];

const MONTH_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export function PlayersHub() {
  const [activeTab, setActiveTab] = useState<PlayersTab>("records");
  const [query, setQuery] = useState("");
  const [positionFilter, setPositionFilter] = useState<string>("ALL");
  const [clubFilter, setClubFilter] = useState<string>("ALL");
  const [playerSort, setPlayerSort] = useState<PlayerSort>("goals");

  const [transferType, setTransferType] = useState<TransferFilter>("all");
  const [transferSort, setTransferSort] = useState<TransferSort>("adjusted");

  const analytics = useMemo(() => computePlayerHubAnalytics(), []);

  const clubOptions = useMemo(() => {
    const representedIds = new Set<string>();
    for (const p of PLAYERS) {
      for (const s of p.stints) {
        if (s.clubId) representedIds.add(s.clubId);
      }
    }
    const list = TEAMS.filter((t) => representedIds.has(t.id)).map((t) => ({
      value: t.id,
      label: t.shortName,
      sublabel: t.state,
      iconUrl: t.logo,
    }));
    return [{ value: "ALL", label: "Todos os clubes" }, ...list];
  }, []);

  const filteredPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLAYERS.filter((p) => {
      if (positionFilter !== "ALL" && p.position !== (positionFilter as PlayerPosition)) {
        return false;
      }
      if (clubFilter !== "ALL" && !p.stints.some((s) => s.clubId === clubFilter)) {
        return false;
      }
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q) ||
          p.stints.some((s) => s.clubName.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    }).sort((a, b) => {
      if (playerSort === "name") return a.name.localeCompare(b.name, "pt-BR");
      if (playerSort === "assists") return b.assists - a.assists || b.goals - a.goals;
      if (playerSort === "ga") return b.goals + b.assists - (a.goals + a.assists);
      if (playerSort === "matches") return b.matches - a.matches;
      return b.goals - a.goals || b.assists - a.assists;
    });
  }, [query, positionFilter, clubFilter, playerSort]);

  const filteredTransfers = useMemo(() => {
    return TRANSFERS.filter((t) => {
      if (transferType !== "all" && t.type !== transferType) return false;
      return true;
    }).sort((a, b) => {
      if (transferSort === "nominal") return b.feeBrlMillions - a.feeBrlMillions;
      if (transferSort === "eur") return b.feeEurMillions - a.feeEurMillions;
      if (transferSort === "year") return b.year - a.year || b.month - a.month;
      return b.adjustedBrlMillions - a.adjustedBrlMillions;
    });
  }, [transferType, transferSort]);

  const tabs: { id: PlayersTab; label: string; badge: string }[] = [
    { id: "records", label: "Artilharia & Recordes", badge: "2006–2026" },
    { id: "directory", label: "Jogadores & Clubes", badge: String(PLAYERS.length) },
    { id: "transfers", label: "Transferências & Inflação", badge: String(TRANSFERS.length) },
  ];

  const topScorerAllTime = analytics.byGoals[0];
  const topAssisterAllTime = analytics.byAssists[0];
  const highestBoot = analytics.highestGoldenBoots[0];
  const lowestBoot = analytics.lowestGoldenBoots[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      {/* Editorial Hero */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
        <div className="h-[3px] w-full bg-[#146C43]" />
        <div className="px-5 pt-6 pb-0 sm:px-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
                Arquivo Individual · Pontos Corridos
              </p>
              <h1 className="font-serif mt-1 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[42px]">
                Jogadores, Artilharia & Transferências
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[#66645E]">
                Histórico de clubes por mês/ano, rankings de gols e assistências, extremos de
                artilharia e valores corrigidos pelo IPCA.
              </p>
            </div>
          </div>

          <nav
            aria-label="Seções de jogadores"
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
                  {active && (
                    <motion.span
                      layoutId="players-tab-underline"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[#141413]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      <AnimatePresence mode="wait">
        {/* ================================================================ */}
        {/* TAB 1: ARTILHARIA & RECORDES                                     */}
        {/* ================================================================ */}
        {activeTab === "records" && (
          <motion.div
            key="players-records"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-6"
          >
            {/* Top KPI Strip */}
            <section className="grid grid-cols-2 divide-y divide-[#EFECE5] overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white md:grid-cols-4 md:divide-x md:divide-y-0">
              <Link
                href={`/jogadores/${topScorerAllTime.id}`}
                className="group p-5 transition-colors hover:bg-[#FAF9F6]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                  Maior goleador histórico
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[32px] font-medium leading-none text-[#141413] group-hover:text-[#146C43]">
                  {topScorerAllTime.goals} gols
                </div>
                <p className="font-mono mt-2 text-[11px] text-[#66645E]">
                  {topScorerAllTime.name} · {topScorerAllTime.matches} jogos
                </p>
              </Link>

              <Link
                href={`/jogadores/${topAssisterAllTime.id}`}
                className="group p-5 transition-colors hover:bg-[#FAF9F6]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
                  Maior garçom histórico
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[32px] font-medium leading-none text-[#141413] group-hover:text-[#146C43]">
                  {topAssisterAllTime.assists} assist.
                </div>
                <p className="font-mono mt-2 text-[11px] text-[#66645E]">
                  {topAssisterAllTime.name} · {topAssisterAllTime.goals + topAssisterAllTime.assists} G+A
                </p>
              </Link>

              <Link
                href={`/jogadores/${highestBoot.playerId}`}
                className="group p-5 transition-colors hover:bg-[#FAF9F6]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#146C43]">
                  Artilharia recorde (20 clubes)
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[32px] font-medium leading-none text-[#146C43]">
                  {highestBoot.goals} gols
                </div>
                <p className="font-mono mt-2 text-[11px] text-[#66645E]">
                  {highestBoot.name} · {highestBoot.year}
                </p>
              </Link>

              <Link
                href={`/jogadores/${lowestBoot.playerId}`}
                className="group p-5 transition-colors hover:bg-[#FAF9F6]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#B91C1C]">
                  Menor artilharia (Série A)
                </span>
                <div className="font-serif tabular-nums mt-1.5 text-[32px] font-medium leading-none text-[#B91C1C]">
                  {lowestBoot.goals} gols
                </div>
                <p className="font-mono mt-2 text-[11px] text-[#66645E]">
                  {lowestBoot.year} · Empate triplo
                </p>
              </Link>
            </section>

            {/* 12 Top-10 Cards Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* 1. Maiores Artilheiros Históricos */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Maiores artilheiros históricos
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Gols acumulados na era dos pontos corridos
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.byGoals.slice(0, 10).map((p, i) => (
                    <Link
                      key={p.id}
                      href={`/jogadores/${p.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{i + 1}º</span>
                        <span className="truncate font-medium text-[#141413]">{p.name}</span>
                        <span className="font-mono text-[10.5px] text-[#8A877F]">
                          {p.position} · {p.matches}J
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                        {p.goals} gols
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* 2. Maiores Garçons (Assistências) */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Maiores garçons (assistências)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Passes para gol acumulados na Série A
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.byAssists.slice(0, 10).map((p, i) => (
                    <Link
                      key={p.id}
                      href={`/jogadores/${p.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{i + 1}º</span>
                        <span className="truncate font-medium text-[#141413]">{p.name}</span>
                        <span className="font-mono text-[10.5px] text-[#8A877F]">
                          {p.position} · {p.matches}J
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                        {p.assists} assist.
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* 3. Artilheiros com MAIS gols em 1 edição */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Artilheiros com mais gols (1 edição)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Maiores marcas de artilharia da Série A (2006–2026)
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.highestGoldenBoots.map((sc, i) => {
                    const team = TEAMS_BY_ID[sc.teamId];
                    return (
                      <Link
                        key={`hi-${sc.year}-${sc.playerId}`}
                        href={`/jogadores/${sc.playerId}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          {team && <ClubBadge team={team} size="xs" />}
                          <span className="truncate font-medium text-[#141413]">{sc.name}</span>
                          <span className="font-mono text-[11px] text-[#8A877F]">{sc.year}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                          {sc.goals} gols
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 4. Artilheiros com MENOS gols em 1 edição */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Artilheiros com menos gols (1 edição)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Edições em que menos gols bastaram para levar a chuteira de ouro
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.lowestGoldenBoots.map((sc, i) => {
                    const team = TEAMS_BY_ID[sc.teamId];
                    return (
                      <Link
                        key={`lo-${sc.year}-${sc.playerId}`}
                        href={`/jogadores/${sc.playerId}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          {team && <ClubBadge team={team} size="xs" />}
                          <span className="truncate font-medium text-[#141413]">{sc.name}</span>
                          <span className="font-mono text-[11px] text-[#8A877F]">{sc.year}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#B91C1C]">
                          {sc.goals} gols
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 5. Participações diretas em gol (G+A) */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Mais participações em gol (G + A)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Soma de gols marcados e assistências distribuídas
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.byGA.slice(0, 10).map((p, i) => (
                    <Link
                      key={p.id}
                      href={`/jogadores/${p.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{i + 1}º</span>
                        <span className="truncate font-medium text-[#141413]">{p.name}</span>
                        <span className="font-mono text-[10.5px] text-[#8A877F]">
                          {p.goals}G + {p.assists}A
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#92400E]">
                        {p.goals + p.assists} G+A
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* 6. Melhor média de gols por jogo */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Melhor média de gols por jogo
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Eficiência ofensiva · mínimo de 50 partidas na Série A
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.byGoalsPerMatch.slice(0, 10).map((p, i) => (
                    <Link
                      key={p.id}
                      href={`/jogadores/${p.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{i + 1}º</span>
                        <span className="truncate font-medium text-[#141413]">{p.name}</span>
                        <span className="font-mono text-[10.5px] text-[#8A877F]">
                          {p.goals}G em {p.matches}J
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                        {formatDecimal(p.goals / p.matches, 2)}/J
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* 7. Maiores garçons em 1 edição */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Maiores garçons em 1 edição
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Recordes individuais de assistências numa temporada
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.highestAssistSeasons.map((a, i) => {
                    const team = TEAMS_BY_ID[a.teamId];
                    return (
                      <Link
                        key={`ast-${a.year}-${a.playerId}`}
                        href={`/jogadores/${a.playerId}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          {team && <ClubBadge team={team} size="xs" />}
                          <span className="truncate font-medium text-[#141413]">{a.name}</span>
                          <span className="font-mono text-[11px] text-[#8A877F]">{a.year}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                          {a.assists} assist.
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 8. Andarilhos da bola (Mais clubes brasileiros) */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Andarilhos da bola
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Jogadores que vestiram mais camisas brasileiras diferentes
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.byClubsCount.slice(0, 10).map((p, i) => {
                    const uniqueBrClubs = new Set(
                      p.stints.filter((s) => s.clubId).map((s) => s.clubId)
                    ).size;
                    return (
                      <Link
                        key={p.id}
                        href={`/jogadores/${p.id}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          <span className="truncate font-medium text-[#141413]">{p.name}</span>
                          <span className="font-mono text-[10.5px] text-[#8A877F]">
                            {p.stints.length} passagens
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                          {uniqueBrClubs} clubes
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 9. Clubes que mais formaram artilheiros */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Clubes com mais artilheiros (Série A)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Quantas vezes cada clube teve o goleador da edição (2006–2026)
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.clubsMostGoldenBoots.slice(0, 10).map((c, i) => {
                    const team = TEAMS_BY_ID[c.teamId];
                    if (!team) return null;
                    return (
                      <Link
                        key={c.teamId}
                        href={`/times/${c.teamId}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          <ClubBadge team={team} size="xs" />
                          <span className="truncate font-medium text-[#141413]">
                            {team.shortName}
                          </span>
                          <span className="font-mono truncate text-[10.5px] text-[#8A877F]">
                            {c.years.join(", ")}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums shrink-0 text-[12.5px] font-semibold text-[#92400E]">
                          {c.count}×
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 10. Mais jogos no Brasileirão */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Longevidade · Mais jogos na Série A
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Jogadores com maior número de partidas disputadas
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.byMatches.slice(0, 10).map((p, i) => (
                    <Link
                      key={p.id}
                      href={`/jogadores/${p.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{i + 1}º</span>
                        <span className="truncate font-medium text-[#141413]">{p.name}</span>
                        <span className="font-mono text-[10.5px] text-[#8A877F]">
                          {p.position} · nasc. {p.birthYear}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#141413]">
                        {p.matches} jogos
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* 11. Série B: Maiores Artilharias */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Série B · Maiores artilharias (1 edição)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Recordes de gols na segunda divisão (2006–2026)
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.highestSerieBScorers.map((sc, i) => {
                    const team = TEAMS_BY_ID[sc.teamId];
                    return (
                      <Link
                        key={`sb-hi-${sc.year}`}
                        href={`/campeonatos/serie-b/${sc.year}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          {team && <ClubBadge team={team} size="xs" />}
                          <span className="truncate font-medium text-[#141413]">{sc.name}</span>
                          <span className="font-mono text-[11px] text-[#8A877F]">{sc.year}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#146C43]">
                          {sc.goals} gols
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 12. Série B: Menores Artilharias */}
              <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
                <div className="border-b border-[#E6E3DB] bg-[#F7F6F2] px-4 py-3">
                  <h3 className="font-serif text-[18px] font-medium text-[#141413]">
                    Série B · Menores artilharias (1 edição)
                  </h3>
                  <p className="font-mono text-[10.5px] text-[#8A877F]">
                    Edições com artilheiro de menor contagem na Série B
                  </p>
                </div>
                <div className="divide-y divide-[#EFECE5]">
                  {analytics.lowestSerieBScorers.map((sc, i) => {
                    const team = TEAMS_BY_ID[sc.teamId];
                    return (
                      <Link
                        key={`sb-lo-${sc.year}`}
                        href={`/campeonatos/serie-b/${sc.year}`}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">
                            {i + 1}º
                          </span>
                          {team && <ClubBadge team={team} size="xs" />}
                          <span className="truncate font-medium text-[#141413]">{sc.name}</span>
                          <span className="font-mono text-[11px] text-[#8A877F]">{sc.year}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[12.5px] font-semibold text-[#B91C1C]">
                          {sc.goals} gols
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Full Season-by-Season Golden Boot, Assist Leader & MVP Ledger */}
            <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
              <div className="border-b border-[#EFECE5] px-5 py-4">
                <h2 className="font-serif text-[22px] font-medium text-[#141413]">
                  Artilheiros, Garçons & Craques por Edição (Série A)
                </h2>
                <p className="mt-0.5 text-[12px] text-[#8A877F]">
                  Linha do tempo completa de 2006 a 2026
                </p>
              </div>
              {/* Mobile Stacked Cards */}
              <div className="divide-y divide-[#EFECE5] md:hidden">
                {[...TOP_SCORERS_SERIE_A].reverse().map((row) => {
                  const astTeam = TEAMS_BY_ID[row.assistLeader.teamId];
                  const mvpTeam = TEAMS_BY_ID[row.mvp.teamId];
                  return (
                    <div key={`m-sc-${row.year}`} className="space-y-2 px-4 py-3.5">
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/campeonatos/serie-a/${row.year}`}
                          className="font-mono tabular-nums text-[14px] font-semibold text-[#141413] hover:text-[#146C43]"
                        >
                          Edição {row.year}
                        </Link>
                        <span className="font-mono tabular-nums rounded-md bg-[#146C43]/10 px-2 py-0.5 text-[11.5px] font-semibold text-[#146C43]">
                          {row.scorers[0]?.goals} gols
                        </span>
                      </div>
                      <div className="space-y-1 text-[12.5px]">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="font-mono text-[10px] uppercase text-[#8A877F]">
                            Artilheiro:
                          </span>
                          {row.scorers.map((sc) => {
                            const t = TEAMS_BY_ID[sc.teamId];
                            return (
                              <Link
                                key={sc.playerId}
                                href={`/jogadores/${sc.playerId}`}
                                className="inline-flex items-center gap-1 font-medium text-[#141413]"
                              >
                                {t && <ClubBadge team={t} size="xs" />}
                                <span>{sc.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-2 text-[#66645E]">
                          <span className="font-mono text-[10px] uppercase text-[#8A877F]">
                            Garçom:
                          </span>
                          <Link
                            href={`/jogadores/${row.assistLeader.playerId}`}
                            className="inline-flex items-center gap-1 text-[#141413]"
                          >
                            {astTeam && <ClubBadge team={astTeam} size="xs" />}
                            <span>{row.assistLeader.name}</span>
                            <span className="font-mono text-[11px] text-[#8A877F]">
                              ({row.assistLeader.assists}A)
                            </span>
                          </Link>
                        </div>
                        <div className="flex items-center gap-2 text-[#66645E]">
                          <span className="font-mono text-[10px] uppercase text-[#8A877F]">
                            Craque:
                          </span>
                          <Link
                            href={`/jogadores/${row.mvp.playerId}`}
                            className="inline-flex items-center gap-1"
                          >
                            {mvpTeam && <ClubBadge team={mvpTeam} size="xs" />}
                            <span>{row.mvp.name}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#66645E]">
                      <th className="py-3 pl-5 pr-2">Ano</th>
                      <th className="px-3 py-3">Artilheiro(s)</th>
                      <th className="px-3 py-3 text-right">Gols</th>
                      <th className="px-3 py-3">Líder de Assistências</th>
                      <th className="hidden py-3 pl-3 pr-5 md:table-cell">Craque do Brasileirão</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] text-[13px]">
                    {[...TOP_SCORERS_SERIE_A].reverse().map((row) => {
                      const astTeam = TEAMS_BY_ID[row.assistLeader.teamId];
                      const mvpTeam = TEAMS_BY_ID[row.mvp.teamId];
                      return (
                        <tr key={row.year} className="transition-colors hover:bg-[#FAF9F6]">
                          <td className="font-mono tabular-nums py-3 pl-5 pr-2 font-semibold text-[#141413]">
                            <Link
                              href={`/campeonatos/serie-a/${row.year}`}
                              className="hover:text-[#146C43]"
                            >
                              {row.year}
                            </Link>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              {row.scorers.map((sc) => {
                                const t = TEAMS_BY_ID[sc.teamId];
                                return (
                                  <Link
                                    key={sc.playerId}
                                    href={`/jogadores/${sc.playerId}`}
                                    className="inline-flex items-center gap-1.5 font-medium text-[#141413] hover:text-[#146C43]"
                                  >
                                    {t && <ClubBadge team={t} size="xs" />}
                                    <span>{sc.name}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          </td>
                          <td className="font-mono tabular-nums px-3 py-3 text-right font-semibold text-[#146C43]">
                            {row.scorers[0]?.goals}
                          </td>
                          <td className="px-3 py-3">
                            <Link
                              href={`/jogadores/${row.assistLeader.playerId}`}
                              className="inline-flex items-center gap-1.5 text-[#141413] hover:text-[#146C43]"
                            >
                              {astTeam && <ClubBadge team={astTeam} size="xs" />}
                              <span>{row.assistLeader.name}</span>
                              <span className="font-mono text-[11px] text-[#8A877F]">
                                ({row.assistLeader.assists}A)
                              </span>
                            </Link>
                          </td>
                          <td className="hidden py-3 pl-3 pr-5 md:table-cell">
                            <Link
                              href={`/jogadores/${row.mvp.playerId}`}
                              className="inline-flex items-center gap-1.5 text-[#66645E] hover:text-[#141413]"
                            >
                              {mvpTeam && <ClubBadge team={mvpTeam} size="xs" />}
                              <span>{row.mvp.name}</span>
                            </Link>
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

        {/* ================================================================ */}
        {/* TAB 2: DIRETÓRIO DE JOGADORES                                    */}
        {/* ================================================================ */}
        {activeTab === "directory" && (
          <motion.div
            key="players-directory"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-5"
          >
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#E6E3DB] bg-white px-3.5 py-3 sm:gap-3 sm:px-4">
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar jogador ou clube..."
                    className="h-8 w-full rounded-md border border-[#E6E3DB] bg-[#FAF9F6] pl-8 pr-7 text-[12.5px] text-[#141413] placeholder:text-[#9A978F] outline-none focus:border-[#141413] focus:bg-white"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[#8A877F] hover:text-[#141413]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <CustomSelect
                  options={POS_OPTIONS}
                  value={positionFilter}
                  onChange={setPositionFilter}
                  ariaLabel="Filtrar por posição"
                  compact
                />

                <CustomSelect
                  options={clubOptions}
                  value={clubFilter}
                  onChange={setClubFilter}
                  ariaLabel="Filtrar por clube"
                  searchable
                  searchPlaceholder="Filtrar clube..."
                  compact
                  menuClassName="w-[220px]"
                />

                <CustomSelect
                  options={PLAYER_SORT_OPTIONS}
                  value={playerSort}
                  onChange={setPlayerSort}
                  ariaLabel="Ordenar jogadores"
                  compact
                />
              </div>

              <span className="font-mono tabular-nums text-[11px] text-[#8A877F]">
                {filteredPlayers.length} {filteredPlayers.length === 1 ? "jogador" : "jogadores"}
              </span>
            </div>

            {/* Clean Independent Cards Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlayers.map((p) => {
                const brClubIds = Array.from(
                  new Set(p.stints.filter((s) => s.clubId).map((s) => s.clubId!))
                );
                return (
                  <Link
                    key={p.id}
                    href={`/jogadores/${p.id}`}
                    className="group flex flex-col justify-between rounded-xl border border-[#E6E3DB] bg-white p-4 transition-all hover:border-[#141413]/35 hover:bg-[#FAF9F6]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="truncate text-[15px] font-semibold text-[#141413] transition-colors group-hover:text-[#146C43]">
                              {p.name}
                            </h3>
                            <span className="font-mono rounded bg-[#F2F0EA] px-1.5 py-0.5 text-[10px] font-semibold text-[#66645E]">
                              {p.position}
                            </span>
                          </div>
                          <p className="font-mono mt-0.5 text-[11px] text-[#8A877F]">
                            {p.nationality} · {p.birthYear}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#C7C3B8] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                      </div>

                      {/* Clubs played for */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {brClubIds.slice(0, 7).map((cid) => {
                          const t = TEAMS_BY_ID[cid];
                          if (!t) return null;
                          return <ClubBadge key={cid} team={t} size="xs" />;
                        })}
                        {brClubIds.length > 7 && (
                          <span className="font-mono text-[10px] text-[#8A877F]">
                            +{brClubIds.length - 7}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="font-mono tabular-nums mt-4 grid grid-cols-3 gap-2 border-t border-[#EFECE5] pt-3">
                      <div>
                        <span className="block font-sans text-[10px] uppercase tracking-[0.04em] text-[#8A877F]">
                          Gols
                        </span>
                        <span className="text-[13.5px] font-semibold text-[#141413]">
                          {p.goals}
                        </span>
                      </div>
                      <div>
                        <span className="block font-sans text-[10px] uppercase tracking-[0.04em] text-[#8A877F]">
                          Assist.
                        </span>
                        <span className="text-[13.5px] font-semibold text-[#141413]">
                          {p.assists}
                        </span>
                      </div>
                      <div>
                        <span className="block font-sans text-[10px] uppercase tracking-[0.04em] text-[#8A877F]">
                          Jogos
                        </span>
                        <span className="text-[13.5px] font-semibold text-[#66645E]">
                          {p.matches}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: TRANSFERÊNCIAS & INFLAÇÃO (IPCA)                          */}
        {/* ================================================================ */}
        {activeTab === "transfers" && (
          <motion.div
            key="players-transfers"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-5"
          >
            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E3DB] bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <SegmentedControl
                  options={TRANSFER_TYPE_OPTIONS}
                  value={transferType}
                  onChange={setTransferType}
                  layoutId="transfer-type-pill"
                />
                <CustomSelect
                  options={TRANSFER_SORT_OPTIONS}
                  value={transferSort}
                  onChange={setTransferSort}
                  ariaLabel="Ordenar transferências"
                  compact
                />
              </div>
              <span className="font-mono text-[11px] text-[#8A877F]">
                Passe o mouse no ícone ⓘ para ver a correção pelo IPCA (base 2026)
              </span>
            </div>

            {/* Transfers: Mobile Cards + Desktop Table */}
            <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
              {/* Mobile Cards */}
              <div className="divide-y divide-[#EFECE5] md:hidden">
                {filteredTransfers.map((tr, i) => {
                  const fromT = tr.fromClubId ? TEAMS_BY_ID[tr.fromClubId] : undefined;
                  const toT = tr.toClubId ? TEAMS_BY_ID[tr.toClubId] : undefined;
                  return (
                    <div key={`m-tr-${tr.id}`} className="space-y-2 px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[11px] text-[#8A877F]">{i + 1}º</span>
                          <Link
                            href={`/jogadores/${tr.playerId}`}
                            className="truncate text-[14.5px] font-semibold text-[#141413] hover:text-[#146C43]"
                          >
                            {tr.playerName}
                          </Link>
                        </div>
                        <span
                          className={cn(
                            "font-mono shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                            tr.type === "venda"
                              ? "bg-[#146C43]/10 text-[#146C43]"
                              : tr.type === "compra"
                              ? "bg-[#FEF3C7] text-[#92400E]"
                              : "bg-[#F2F0EA] text-[#141413]"
                          )}
                        >
                          {tr.type}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                        {fromT && <ClubBadge team={fromT} size="xs" />}
                        <span className="text-[#66645E]">{tr.fromClub}</span>
                        <ArrowRight className="h-3 w-3 text-[#8A877F]" />
                        {toT && <ClubBadge team={toT} size="xs" />}
                        <span className="font-medium text-[#141413]">{tr.toClub}</span>
                        <span className="font-mono text-[11px] text-[#8A877F]">
                          · {MONTH_SHORT[tr.month - 1] ?? tr.month}/{tr.year}
                        </span>
                      </div>

                      <div className="font-mono tabular-nums flex items-baseline justify-between gap-2 rounded-lg bg-[#FAF9F6] px-3 py-2 text-[12px]">
                        <div>
                          <span className="block text-[9.5px] uppercase text-[#8A877F]">Na época</span>
                          <span className="font-medium text-[#141413]">
                            R$ {formatDecimal(tr.feeBrlMillions, 1)} mi
                          </span>
                          <span className="ml-1 text-[10.5px] text-[#8A877F]">
                            (€{formatDecimal(tr.feeEurMillions, 1)}m)
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[9.5px] uppercase text-[#146C43]">
                            IPCA 2026
                          </span>
                          <span className="font-semibold text-[#146C43]">
                            R$ {formatDecimal(tr.adjustedBrlMillions, 1)} mi
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] leading-snug text-[#8A877F]">{tr.inflationNote}</p>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E6E3DB] bg-[#F7F6F2] font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#66645E]">
                      <th className="w-10 py-3 pl-5 pr-1">#</th>
                      <th className="px-3 py-3">Jogador</th>
                      <th className="px-3 py-3">Negociação</th>
                      <th className="px-3 py-3">Data</th>
                      <th className="px-3 py-3">Tipo</th>
                      <th className="px-3 py-3 text-right">Na época</th>
                      <th className="py-3 pl-3 pr-5 text-right">Corrigido (IPCA 2026)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] text-[13px]">
                    {filteredTransfers.map((tr, i) => {
                      const fromT = tr.fromClubId ? TEAMS_BY_ID[tr.fromClubId] : undefined;
                      const toT = tr.toClubId ? TEAMS_BY_ID[tr.toClubId] : undefined;
                      return (
                        <tr key={tr.id} className="transition-colors hover:bg-[#FAF9F6]">
                          <td className="font-mono tabular-nums py-3 pl-5 pr-1 text-[12px] text-[#8A877F]">
                            {i + 1}
                          </td>
                          <td className="px-3 py-3 font-medium text-[#141413]">
                            <Link
                              href={`/jogadores/${tr.playerId}`}
                              className="hover:text-[#146C43]"
                            >
                              {tr.playerName}
                            </Link>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                              {fromT && <ClubBadge team={fromT} size="xs" />}
                              <span className="text-[#66645E]">{tr.fromClub}</span>
                              <ArrowRight className="h-3 w-3 text-[#8A877F]" />
                              {toT && <ClubBadge team={toT} size="xs" />}
                              <span className="font-medium text-[#141413]">{tr.toClub}</span>
                            </div>
                          </td>
                          <td className="font-mono tabular-nums px-3 py-3 text-[12px] text-[#66645E]">
                            {MONTH_SHORT[tr.month - 1] ?? tr.month}/{tr.year}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={cn(
                                "font-mono inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                                tr.type === "venda"
                                  ? "bg-[#146C43]/10 text-[#146C43]"
                                  : tr.type === "compra"
                                  ? "bg-[#FEF3C7] text-[#92400E]"
                                  : "bg-[#F2F0EA] text-[#141413]"
                              )}
                            >
                              {tr.type}
                            </span>
                          </td>
                          <td className="font-mono tabular-nums px-3 py-3 text-right">
                            <span className="block font-medium text-[#141413]">
                              R$ {formatDecimal(tr.feeBrlMillions, 1)} mi
                            </span>
                            <span className="block text-[10.5px] text-[#8A877F]">
                              € {formatDecimal(tr.feeEurMillions, 1)} mi
                            </span>
                          </td>
                          <td className="font-mono tabular-nums py-3 pl-3 pr-5 text-right">
                            <div className="group/ipca relative inline-flex items-center justify-end gap-1.5">
                              <span className="font-semibold text-[#146C43]">
                                R$ {formatDecimal(tr.adjustedBrlMillions, 1)} mi
                              </span>
                              <span
                                className="inline-flex cursor-help text-[#8A877F] hover:text-[#141413]"
                                aria-label={tr.inflationNote}
                              >
                                <Info className="h-3.5 w-3.5" />
                              </span>
                              <span
                                role="tooltip"
                                className="pointer-events-none invisible absolute right-0 top-full z-50 mt-1.5 w-[270px] rounded-lg bg-[#141413] p-2.5 text-left font-sans text-[11px] font-normal leading-relaxed text-[#FAF9F6] opacity-0 shadow-xl transition-opacity duration-150 group-hover/ipca:visible group-hover/ipca:opacity-100"
                              >
                                {tr.inflationNote}
                              </span>
                            </div>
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
      </AnimatePresence>
    </motion.div>
  );
}

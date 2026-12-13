"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { TEAMS_BY_ID } from "@/lib/data-loader";
import { formatMonthYear, getPlayerTransfers, ymToMonths } from "@/lib/players-data";
import type { PlayerRecord } from "@/lib/types";
import { formatDecimal } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";

const POS_LABELS: Record<PlayerRecord["position"], string> = {
  GOL: "Goleiro",
  ZAG: "Zagueiro",
  LAT: "Lateral",
  VOL: "Volante",
  MEI: "Meia",
  ATA: "Atacante",
};

function formatDuration(from: string, to: string | null): string {
  const months = Math.max(1, ymToMonths(to) - ymToMonths(from) + 1);
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (rem === 0) return `${years} ${years === 1 ? "ano" : "anos"}`;
  return `${years}a ${rem}m`;
}

export function PlayerProfile({ player }: { player: PlayerRecord }) {
  const transfers = getPlayerTransfers(player.id);
  const ga = player.goals + player.assists;
  const goalsPerMatch = player.matches > 0 ? player.goals / player.matches : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <Link
          href="/jogadores"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Jogadores & Artilharia
        </Link>
      </div>

      {/* Hero Dossier */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
        <div className="h-[3px] w-full bg-[#146C43]" />
        <div className="p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-[34px] font-medium leading-none tracking-[-0.025em] text-[#141413] sm:text-[42px]">
                  {player.name}
                </h1>
                <span className="font-mono rounded-md bg-[#F2F0EA] px-2 py-0.5 text-[11.5px] font-semibold text-[#141413]">
                  {POS_LABELS[player.position]}
                </span>
              </div>
              <p className="mt-2 text-[13px] text-[#66645E]">{player.fullName}</p>
              <p className="font-mono mt-1 text-[11.5px] text-[#8A877F]">
                {player.nationality} · Nascido em {player.birthYear} · {player.stints.length}{" "}
                {player.stints.length === 1 ? "passagem registrada" : "passagens registradas"}
              </p>
            </div>

            {player.awards.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {player.awards.map((aw) => (
                  <span
                    key={aw}
                    className="font-mono rounded-md bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E]"
                  >
                    {aw}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 divide-y divide-[#EFECE5] border-t border-[#EFECE5] bg-[#F7F6F2] sm:grid-cols-6 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
              Jogos
            </span>
            <span className="font-serif tabular-nums mt-1 block text-[28px] font-medium leading-none text-[#141413]">
              {player.matches}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
              Gols
            </span>
            <span className="font-serif tabular-nums mt-1 block text-[28px] font-medium leading-none text-[#146C43]">
              {player.goals}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
              Assistências
            </span>
            <span className="font-serif tabular-nums mt-1 block text-[28px] font-medium leading-none text-[#141413]">
              {player.assists}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
              G + A
            </span>
            <span className="font-serif tabular-nums mt-1 block text-[28px] font-medium leading-none text-[#92400E]">
              {ga}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
              Média G/J
            </span>
            <span className="font-serif tabular-nums mt-1 block text-[28px] font-medium leading-none text-[#141413]">
              {formatDecimal(goalsPerMatch, 2)}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="font-mono block text-[10px] uppercase tracking-[0.07em] text-[#8A877F]">
              Títulos Série A
            </span>
            <span className="font-serif tabular-nums mt-1 block text-[28px] font-medium leading-none text-[#141413]">
              {player.titles}
            </span>
          </div>
        </div>
      </section>

      {/* Club Stints Timeline (Mês/Ano -> Mês/Ano) */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
        <div className="border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-3.5 sm:px-6">
          <h2 className="font-serif text-[21px] font-medium text-[#141413]">
            Trajetória de clubes (mês e ano)
          </h2>
          <p className="font-mono text-[10.5px] text-[#8A877F]">
            Período completo de cada passagem em ordem cronológica
          </p>
        </div>

        <div className="divide-y divide-[#EFECE5]">
          {player.stints.map((st, idx) => {
            const team = st.clubId ? TEAMS_BY_ID[st.clubId] : undefined;
            return (
              <div
                key={`${st.clubName}-${st.from}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono w-6 text-[11px] text-[#8A877F]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {team ? (
                    <Link
                      href={`/times/${team.id}`}
                      className="group inline-flex items-center gap-2.5"
                    >
                      <ClubBadge team={team} size="sm" />
                      <span className="text-[14px] font-semibold text-[#141413] group-hover:text-[#146C43]">
                        {team.name}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#C7C3B8] group-hover:text-[#146C43]" />
                    </Link>
                  ) : (
                    <div className="inline-flex items-center gap-2.5">
                      <span className="font-mono flex h-7 w-7 items-center justify-center rounded-md border border-[#E6E3DB] bg-[#FAF9F6] text-[10px] font-semibold text-[#66645E]">
                        EXT
                      </span>
                      <span className="text-[14px] font-medium text-[#66645E]">
                        {st.clubName}
                      </span>
                    </div>
                  )}
                </div>

                <div className="font-mono tabular-nums flex items-center gap-3 text-[12px]">
                  <span className="text-[#141413]">
                    {formatMonthYear(st.from)} → {formatMonthYear(st.to)}
                  </span>
                  <span className="rounded bg-[#F2F0EA] px-2 py-0.5 text-[10.5px] text-[#66645E]">
                    {formatDuration(st.from, st.to)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transfers with IPCA note */}
      {transfers.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
          <div className="border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-3.5 sm:px-6">
            <h2 className="font-serif text-[21px] font-medium text-[#141413]">
              Transferências registradas & correção pela inflação
            </h2>
          </div>
          <div className="divide-y divide-[#EFECE5]">
            {transfers.map((tr) => {
              const fromT = tr.fromClubId ? TEAMS_BY_ID[tr.fromClubId] : undefined;
              const toT = tr.toClubId ? TEAMS_BY_ID[tr.toClubId] : undefined;
              return (
                <div
                  key={tr.id}
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[14px]">
                      {fromT && <ClubBadge team={fromT} size="xs" />}
                      <span className="text-[#66645E]">{tr.fromClub}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#8A877F]" />
                      {toT && <ClubBadge team={toT} size="xs" />}
                      <span className="font-semibold text-[#141413]">{tr.toClub}</span>
                      <span className="font-mono text-[11px] text-[#8A877F]">
                        ({tr.year})
                      </span>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] text-[#66645E]">
                      <Info className="h-3.5 w-3.5 shrink-0 text-[#146C43]" />
                      {tr.inflationNote}
                    </p>
                  </div>
                  <div className="font-mono tabular-nums text-left sm:text-right">
                    <span className="block text-[14px] font-semibold text-[#146C43]">
                      R$ {formatDecimal(tr.adjustedBrlMillions, 1)} mi (IPCA 2026)
                    </span>
                    <span className="block text-[11px] text-[#8A877F]">
                      Na época: R$ {formatDecimal(tr.feeBrlMillions, 1)} mi (€{" "}
                      {formatDecimal(tr.feeEurMillions, 1)} mi)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </motion.div>
  );
}

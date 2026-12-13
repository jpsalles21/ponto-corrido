"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getClubTrophies, getSeasons, TEAMS, TEAMS_BY_ID } from "@/lib/data-loader";
import { PLAYERS, TRANSFERS } from "@/lib/players-data";
import { computeAllTimeRanking } from "@/lib/standings";
import { cn, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "../ClubBadge";
import {
  EASE_EDITORIAL,
  FeedbackBanner,
  RIGHT_POP,
  RoundStage,
  StreakBadge,
  WRONG_SHAKE,
} from "./GameFeedback";

interface DuelItem {
  id: string;
  title: string;
  subtitle: string;
  clubId?: string;
  value: number;
  displayValue: string;
  note?: string;
}

function DuelEngine({
  items,
  question,
  onScore,
}: {
  items: DuelItem[];
  question: string;
  onScore: (s: number) => void;
}) {
  const pickPair = (): [DuelItem, DuelItem] => {
    for (let i = 0; i < 100; i++) {
      const a = items[Math.floor(Math.random() * items.length)];
      const b = items[Math.floor(Math.random() * items.length)];
      if (a.id !== b.id && a.value !== b.value) return [a, b];
    }
    return [items[0], items[1]];
  };

  const [roundIdx, setRoundIdx] = useState(0);
  const [pair, setPair] = useState<[DuelItem, DuelItem]>(() => pickPair());
  const [chosen, setChosen] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const winnerIdx = pair[0].value > pair[1].value ? 0 : 1;
  const isRight = chosen !== null && chosen === winnerIdx;

  const handleChoose = (idx: number) => {
    if (chosen !== null) return;
    setChosen(idx);
    if (idx === winnerIdx) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  const nextDuel = () => {
    setRoundIdx((i) => i + 1);
    setPair(pickPair());
    setChosen(null);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] font-medium text-[#141413]">{question}</p>
        <StreakBadge streak={streak} />
      </div>

      <RoundStage roundKey={roundIdx}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {pair.map((item, idx) => {
              const team = item.clubId ? TEAMS_BY_ID[item.clubId] : undefined;
              const isWinner = idx === winnerIdx;
              const isSelected = chosen === idx;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  disabled={chosen !== null}
                  whileHover={chosen === null ? { y: -2 } : undefined}
                  whileTap={chosen === null ? { scale: 0.985 } : undefined}
                  animate={
                    chosen !== null && isSelected && isWinner
                      ? RIGHT_POP
                      : chosen !== null && isSelected && !isWinner
                      ? WRONG_SHAKE
                      : undefined
                  }
                  onClick={() => handleChoose(idx)}
                  className={cn(
                    "flex cursor-pointer flex-col items-center justify-between rounded-2xl border p-6 text-center transition-colors",
                    chosen === null
                      ? "border-[#E6E3DB] bg-white hover:border-[#141413] hover:bg-[#FAF9F6]"
                      : isWinner
                      ? "border-[#146C43] bg-[#146C43]/10"
                      : isSelected
                      ? "border-[#B91C1C] bg-[#FEE2E2]"
                      : "border-[#EFECE5] bg-white opacity-60"
                  )}
                >
                  {team && (
                    <div className="mb-3">
                      <ClubBadge team={team} size="md" />
                    </div>
                  )}
                  <h3 className="font-serif text-[24px] font-medium leading-tight text-[#141413]">
                    {item.title}
                  </h3>
                  <p className="font-mono mt-1 text-[11.5px] text-[#66645E]">{item.subtitle}</p>

                  {chosen !== null ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
                      className="mt-4"
                    >
                      <span
                        className={cn(
                          "font-serif tabular-nums text-[30px] font-medium",
                          isWinner ? "text-[#146C43]" : "text-[#141413]"
                        )}
                      >
                        {item.displayValue}
                      </span>
                      {item.note && (
                        <p className="mt-1.5 text-[11px] leading-snug text-[#66645E]">{item.note}</p>
                      )}
                    </motion.div>
                  ) : (
                    <span className="font-mono mt-4 rounded-md bg-[#F2F0EA] px-3 py-1 text-[11px] font-semibold text-[#141413]">
                      Escolher
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {chosen !== null && (
              <FeedbackBanner
                status={isRight ? "correct" : "wrong"}
                title={
                  isRight
                    ? `Acertou! ${pair[winnerIdx].title} leva a melhor.`
                    : `Errou! ${pair[winnerIdx].title} tinha o maior valor.`
                }
                detail={`${pair[0].title}: ${pair[0].displayValue} · ${pair[1].title}: ${pair[1].displayValue}`}
                actionLabel="Próximo duelo"
                onAction={nextDuel}
              />
            )}
          </AnimatePresence>
        </div>
      </RoundStage>
    </div>
  );
}

// 6. Maior ou Menor: Gols
export function GoalsDuelGame({ onScore }: { onScore: (s: number) => void }) {
  const items = useMemo<DuelItem[]>(
    () =>
      PLAYERS.filter((p) => p.goals >= 10).map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.position} · ${p.nationality}`,
        clubId: p.stints.find((s) => s.clubId)?.clubId,
        value: p.goals,
        displayValue: `${p.goals} gols`,
        note: `Em ${p.matches} jogos`,
      })),
    []
  );
  return (
    <DuelEngine
      items={items}
      question="Quem marcou mais gols no Brasileirão?"
      onScore={onScore}
    />
  );
}

// 7. Maior ou Menor: Assistências
export function AssistsDuelGame({ onScore }: { onScore: (s: number) => void }) {
  const items = useMemo<DuelItem[]>(
    () =>
      PLAYERS.filter((p) => p.assists >= 8).map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.position} · ${p.nationality}`,
        clubId: p.stints.find((s) => s.clubId)?.clubId,
        value: p.assists,
        displayValue: `${p.assists} assist.`,
        note: `${p.goals} gols · ${p.matches} jogos`,
      })),
    []
  );
  return (
    <DuelEngine
      items={items}
      question="Quem deu mais assistências no Brasileirão?"
      onScore={onScore}
    />
  );
}

// 8. Maior ou Menor: Pontos Históricos (Série A 2006–2026)
export function PointsDuelGame({ onScore }: { onScore: (s: number) => void }) {
  const items = useMemo<DuelItem[]>(() => {
    const ranking = computeAllTimeRanking(getSeasons("serie-a"));
    return ranking.slice(0, 32).map((r) => {
      const t = TEAMS_BY_ID[r.teamId];
      return {
        id: r.teamId,
        title: t?.shortName ?? r.teamId,
        subtitle: `${r.seasonsPlayed} temporadas na Série A`,
        clubId: r.teamId,
        value: r.points,
        displayValue: `${r.points} pts`,
        note: `Média de ${formatDecimal(r.avgPointsPerSeason, 1)} pts/temp`,
      };
    });
  }, []);
  return (
    <DuelEngine
      items={items}
      question="Qual clube somou mais pontos na Série A (2006–2026)?"
      onScore={onScore}
    />
  );
}

// 9. Duelo de Transferências (Corrigido pelo IPCA 2026)
export function TransferDuelGame({ onScore }: { onScore: (s: number) => void }) {
  const items = useMemo<DuelItem[]>(
    () =>
      TRANSFERS.map((tr) => ({
        id: tr.id,
        title: tr.playerName,
        subtitle: `${tr.fromClub} → ${tr.toClub} (${tr.year})`,
        clubId: tr.fromClubId ?? tr.toClubId,
        value: tr.adjustedBrlMillions,
        displayValue: `R$ ${formatDecimal(tr.adjustedBrlMillions, 1)} mi`,
        note: `Na época: R$ ${formatDecimal(tr.feeBrlMillions, 1)} mi (IPCA ×${formatDecimal(
          tr.ipcaFactor,
          2
        )})`,
      })),
    []
  );
  return (
    <DuelEngine
      items={items}
      question="Qual transferência foi mais cara corrigida pela inflação (IPCA 2026)?"
      onScore={onScore}
    />
  );
}

// 10. Duelo de Sala de Troféus
export function TrophyDuelGame({ onScore }: { onScore: (s: number) => void }) {
  const items = useMemo<DuelItem[]>(
    () =>
      TEAMS.map((t) => {
        const list = getClubTrophies(t.id);
        const total = list.reduce((s, e) => s + e.count, 0);
        return {
          id: t.id,
          title: t.shortName,
          subtitle: `${t.state} · Títulos nacionais & internacionais`,
          clubId: t.id,
          value: total,
          displayValue: `${total} ${total === 1 ? "título" : "títulos"}`,
        };
      }).filter((x) => x.value > 0),
    []
  );
  return (
    <DuelEngine
      items={items}
      question="Qual clube tem mais títulos oficiais (sem estaduais)?"
      onScore={onScore}
    />
  );
}

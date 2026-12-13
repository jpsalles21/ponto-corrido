"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, RefreshCw, Search, Timer } from "lucide-react";
import { getSeasons, TEAMS_BY_ID } from "@/lib/data-loader";
import { PLAYERS, TOP_SCORERS_SERIE_A, TRANSFERS } from "@/lib/players-data";
import { computeAllTimeRanking, computeStandings } from "@/lib/standings";
import { cn, formatDateBR, formatDecimal } from "@/lib/utils";
import { ClubBadge } from "../ClubBadge";
import { StateFlag } from "../StateFlag";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const REGION_BY_UF: Record<string, string> = {
  RS: "Sul",
  SC: "Sul",
  PR: "Sul",
  SP: "Sudeste",
  RJ: "Sudeste",
  MG: "Sudeste",
  ES: "Sudeste",
  BA: "Nordeste",
  PE: "Nordeste",
  CE: "Nordeste",
  RN: "Nordeste",
  AL: "Nordeste",
  MA: "Nordeste",
  SE: "Nordeste",
  PB: "Nordeste",
  PI: "Nordeste",
  GO: "Centro-Oeste",
  MT: "Centro-Oeste",
  MS: "Centro-Oeste",
  DF: "Centro-Oeste",
  PA: "Norte",
  AM: "Norte",
};

// ============================================================================
// 11. ADIVINHE O ANO PELA TABELA (G4 & Z4)
// ============================================================================
export function GuessYearTableGame({ onScore }: { onScore: (s: number) => void }) {
  const seasons = useMemo(() => getSeasons("serie-a"), []);
  const makeRound = () => {
    const s = seasons[Math.floor(Math.random() * seasons.length)];
    const table = computeStandings(s, s.totalRounds, "cumulative");
    const others = shuffle(seasons.filter((x) => x.year !== s.year))
      .slice(0, 3)
      .map((x) => x.year);
    return {
      year: s.year,
      g4: table.slice(0, 4),
      z4: table.slice(16, 20),
      options: shuffle([s.year, ...others]),
    };
  };

  const [round, setRound] = useState(makeRound);
  const [picked, setPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const handlePick = (y: number) => {
    if (picked !== null) return;
    setPicked(y);
    if (y === round.year) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-medium text-[#141413]">
          De qual ano da Série A são este G4 e este Z4?
        </p>
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
          <div className="border-b border-[#EFECE5] bg-[#F7F6F2] px-4 py-2 font-mono text-[10.5px] font-semibold uppercase text-[#146C43]">
            G4 · Topo da Tabela
          </div>
          <div className="divide-y divide-[#EFECE5]">
            {round.g4.map((r) => {
              const t = TEAMS_BY_ID[r.teamId];
              return (
                <div key={r.teamId} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                  <span className="flex items-center gap-2">
                    <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{r.position}º</span>
                    {t && <ClubBadge team={t} size="xs" />}
                    <span className="font-medium text-[#141413]">{t?.shortName}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[12px] font-semibold text-[#141413]">
                    {r.points} pts
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
          <div className="border-b border-[#EFECE5] bg-[#F7F6F2] px-4 py-2 font-mono text-[10.5px] font-semibold uppercase text-[#B91C1C]">
            Z4 · Rebaixados
          </div>
          <div className="divide-y divide-[#EFECE5]">
            {round.z4.map((r) => {
              const t = TEAMS_BY_ID[r.teamId];
              return (
                <div key={r.teamId} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                  <span className="flex items-center gap-2">
                    <span className="font-mono w-5 text-[11.5px] text-[#8A877F]">{r.position}º</span>
                    {t && <ClubBadge team={t} size="xs" />}
                    <span className="font-medium text-[#141413]">{t?.shortName}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[12px] font-semibold text-[#66645E]">
                    {r.points} pts
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {round.options.map((y) => {
          const isRight = y === round.year;
          const isChosen = picked === y;
          return (
            <button
              key={y}
              type="button"
              disabled={picked !== null}
              onClick={() => handlePick(y)}
              className={cn(
                "font-mono tabular-nums cursor-pointer rounded-xl border py-3 text-[16px] font-semibold transition-all",
                picked === null
                  ? "border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413]"
                  : isRight
                  ? "border-[#146C43] bg-[#146C43]/10 text-[#146C43]"
                  : isChosen
                  ? "border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]"
                  : "border-[#EFECE5] bg-white text-[#8A877F] opacity-50"
              )}
            >
              {y}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setRound(makeRound());
              setPicked(null);
            }}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próxima temporada
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 12. QUEM FOI O ARTILHEIRO?
// ============================================================================
export function WhoWasTopScorerGame({ onScore }: { onScore: (s: number) => void }) {
  const makeRound = () => {
    const row = TOP_SCORERS_SERIE_A[Math.floor(Math.random() * TOP_SCORERS_SERIE_A.length)];
    const right = row.scorers[0];
    const allNames = Array.from(
      new Set(TOP_SCORERS_SERIE_A.flatMap((r) => r.scorers.map((s) => s.name)))
    ).filter((n) => !row.scorers.some((s) => s.name === n));
    const distractors = shuffle(allNames).slice(0, 3);
    return {
      year: row.year,
      goals: right.goals,
      teamId: right.teamId,
      correctNames: row.scorers.map((s) => s.name),
      options: shuffle([right.name, ...distractors]),
    };
  };

  const [round, setRound] = useState(makeRound);
  const [picked, setPicked] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  const handlePick = (name: string) => {
    if (picked) return;
    setPicked(name);
    if (round.correctNames.includes(name)) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  const team = TEAMS_BY_ID[round.teamId];

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="rounded-2xl border border-[#E6E3DB] bg-white p-6 text-center">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#8A877F]">
          Artilharia · Série A
        </span>
        <div className="font-serif tabular-nums mt-2 text-[42px] font-medium leading-none text-[#141413]">
          {round.year}
        </div>
        <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[13px] text-[#146C43]">
          {team && <ClubBadge team={team} size="xs" />}
          <span>
            {round.goals} gols · {team?.shortName}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {round.options.map((name) => {
          const isRight = round.correctNames.includes(name);
          const isChosen = picked === name;
          return (
            <button
              key={name}
              type="button"
              disabled={!!picked}
              onClick={() => handlePick(name)}
              className={cn(
                "cursor-pointer rounded-xl border px-4 py-3.5 text-[14px] font-semibold transition-all",
                !picked
                  ? "border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413]"
                  : isRight
                  ? "border-[#146C43] bg-[#146C43]/10 text-[#146C43]"
                  : isChosen
                  ? "border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]"
                  : "border-[#EFECE5] bg-white text-[#8A877F] opacity-50"
              )}
            >
              {name}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setRound(makeRound());
              setPicked(null);
            }}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próxima edição
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 13. QUAL FOI O RESULTADO? (Jogo Real da Base)
// ============================================================================
export function MatchResultQuizGame({ onScore }: { onScore: (s: number) => void }) {
  const seasons = useMemo(() => getSeasons("serie-a"), []);
  const makeRound = () => {
    const s = seasons[Math.floor(Math.random() * seasons.length)];
    const r = s.rounds[Math.floor(Math.random() * s.rounds.length)];
    const m = r.matches[Math.floor(Math.random() * r.matches.length)];
    const outcome =
      m.homeGoals > m.awayGoals ? "H" : m.awayGoals > m.homeGoals ? "A" : "D";
    return { year: s.year, round: r.round, match: m, outcome };
  };

  const [q, setQ] = useState(makeRound);
  const [picked, setPicked] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  const home = TEAMS_BY_ID[q.match.home];
  const away = TEAMS_BY_ID[q.match.away];

  const handlePick = (o: "H" | "D" | "A") => {
    if (picked) return;
    setPicked(o);
    if (o === q.outcome) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="rounded-2xl border border-[#E6E3DB] bg-white p-6 text-center">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#8A877F]">
          Série A {q.year} · Rodada {q.round} · {formatDateBR(q.match.date)}
        </span>

        <div className="mt-5 flex items-center justify-center gap-6">
          <div className="flex flex-col items-center gap-2">
            {home && <ClubBadge team={home} size="md" />}
            <span className="text-[14px] font-semibold text-[#141413]">{home?.shortName}</span>
          </div>

          <div className="font-serif tabular-nums text-[32px] font-medium text-[#141413]">
            {picked ? `${q.match.homeGoals} × ${q.match.awayGoals}` : "? × ?"}
          </div>

          <div className="flex flex-col items-center gap-2">
            {away && <ClubBadge team={away} size="md" />}
            <span className="text-[14px] font-semibold text-[#141413]">{away?.shortName}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {[
          { id: "H" as const, label: `${home?.code ?? "Casa"} venceu` },
          { id: "D" as const, label: "Empate" },
          { id: "A" as const, label: `${away?.code ?? "Fora"} venceu` },
        ].map((opt) => {
          const isRight = opt.id === q.outcome;
          const isChosen = picked === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!!picked}
              onClick={() => handlePick(opt.id)}
              className={cn(
                "cursor-pointer rounded-xl border py-3 text-[13px] font-semibold transition-all",
                !picked
                  ? "border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413]"
                  : isRight
                  ? "border-[#146C43] bg-[#146C43]/10 text-[#146C43]"
                  : isChosen
                  ? "border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]"
                  : "border-[#EFECE5] bg-white text-[#8A877F] opacity-50"
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setQ(makeRound());
              setPicked(null);
            }}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próximo jogo
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 14. CAMPEÃO, G4, MEIO OU Z4?
// ============================================================================
type ZoneBucket = "champion" | "g4" | "mid" | "z4";

export function ZoneClassifierGame({ onScore }: { onScore: (s: number) => void }) {
  const seasons = useMemo(() => getSeasons("serie-a"), []);
  const makeRound = () => {
    const s = seasons[Math.floor(Math.random() * seasons.length)];
    const table = computeStandings(s, s.totalRounds, "cumulative");
    // Bias slightly toward interesting zones (1st, 2-4th, 5-16th, 17-20th)
    const bucketIdx = Math.floor(Math.random() * 4);
    const row =
      bucketIdx === 0
        ? table[0]
        : bucketIdx === 1
        ? table[1 + Math.floor(Math.random() * 3)]
        : bucketIdx === 2
        ? table[4 + Math.floor(Math.random() * 12)]
        : table[16 + Math.floor(Math.random() * 4)];
    const zone: ZoneBucket =
      row.position === 1
        ? "champion"
        : row.position <= 4
        ? "g4"
        : row.position >= 17
        ? "z4"
        : "mid";
    return { year: s.year, row, zone };
  };

  const [round, setRound] = useState(makeRound);
  const [picked, setPicked] = useState<ZoneBucket | null>(null);
  const [streak, setStreak] = useState(0);

  const team = TEAMS_BY_ID[round.row.teamId];

  const handlePick = (z: ZoneBucket) => {
    if (picked) return;
    setPicked(z);
    if (z === round.zone) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="rounded-2xl border border-[#E6E3DB] bg-white p-6 text-center">
        {team && (
          <div className="mb-3 flex justify-center">
            <ClubBadge team={team} size="lg" />
          </div>
        )}
        <h3 className="font-serif text-[28px] font-medium text-[#141413]">
          {team?.name} · {round.year}
        </h3>
        <p className="mt-1 text-[13px] text-[#66645E]">
          Em qual faixa da Série A o clube terminou?
        </p>
        {picked && (
          <p className="font-mono mt-3 text-[12.5px] font-semibold text-[#146C43]">
            Terminou em {round.row.position}º lugar com {round.row.points} pontos.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {(
          [
            { id: "champion", label: "Campeão (1º)" },
            { id: "g4", label: "G4 (2º–4º)" },
            { id: "mid", label: "Meio (5º–16º)" },
            { id: "z4", label: "Rebaixado (Z4)" },
          ] as const
        ).map((opt) => {
          const isRight = opt.id === round.zone;
          const isChosen = picked === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!!picked}
              onClick={() => handlePick(opt.id)}
              className={cn(
                "cursor-pointer rounded-xl border py-3.5 text-[13.5px] font-semibold transition-all",
                !picked
                  ? "border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413]"
                  : isRight
                  ? "border-[#146C43] bg-[#146C43]/10 text-[#146C43]"
                  : isChosen
                  ? "border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]"
                  : "border-[#EFECE5] bg-white text-[#8A877F] opacity-50"
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setRound(makeRound());
              setPicked(null);
            }}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próximo clube
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 15. DETETIVE DE CAMPANHA (Adivinhe o clube pelos números)
// ============================================================================
export function CampaignDetectiveGame({ onScore }: { onScore: (s: number) => void }) {
  const seasons = useMemo(() => getSeasons("serie-a"), []);
  const makeRound = () => {
    const s = seasons[Math.floor(Math.random() * seasons.length)];
    const table = computeStandings(s, s.totalRounds, "cumulative");
    // Pick top 6 or bottom 4 so it's memorable
    const interesting = [...table.slice(0, 5), ...table.slice(17, 20)];
    const target = interesting[Math.floor(Math.random() * interesting.length)];
    const distractors = shuffle(table.filter((r) => r.teamId !== target.teamId))
      .slice(0, 3)
      .map((r) => r.teamId);
    return {
      year: s.year,
      target,
      options: shuffle([target.teamId, ...distractors]),
    };
  };

  const [round, setRound] = useState(makeRound);
  const [picked, setPicked] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  const handlePick = (tid: string) => {
    if (picked) return;
    setPicked(tid);
    if (tid === round.target.teamId) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
        <div className="border-b border-[#EFECE5] bg-[#F7F6F2] px-5 py-3 text-center font-mono text-[11px] uppercase tracking-[0.07em] text-[#66645E]">
          Série A {round.year} · Quem fez esta campanha?
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#EFECE5] py-5 text-center sm:grid-cols-6">
          {[
            { l: "Pos.", v: `${round.target.position}º` },
            { l: "Pts", v: String(round.target.points) },
            { l: "V-E-D", v: `${round.target.wins}-${round.target.draws}-${round.target.losses}` },
            { l: "GP", v: String(round.target.goalsFor) },
            { l: "GC", v: String(round.target.goalsAgainst) },
            {
              l: "SG",
              v:
                round.target.goalDiff > 0
                  ? `+${round.target.goalDiff}`
                  : String(round.target.goalDiff),
            },
          ].map((m) => (
            <div key={m.l} className="px-2">
              <span className="font-mono block text-[10px] uppercase text-[#8A877F]">{m.l}</span>
              <span className="font-serif tabular-nums mt-1 block text-[22px] font-medium text-[#141413]">
                {m.v}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {round.options.map((tid) => {
          const t = TEAMS_BY_ID[tid];
          if (!t) return null;
          const isRight = tid === round.target.teamId;
          const isChosen = picked === tid;
          return (
            <button
              key={tid}
              type="button"
              disabled={!!picked}
              onClick={() => handlePick(tid)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition-all",
                !picked
                  ? "border-[#E6E3DB] bg-white hover:border-[#141413]"
                  : isRight
                  ? "border-[#146C43] bg-[#146C43]/10"
                  : isChosen
                  ? "border-[#B91C1C] bg-[#FEE2E2]"
                  : "border-[#EFECE5] bg-white opacity-50"
              )}
            >
              <span className="flex items-center gap-2.5">
                <ClubBadge team={t} size="sm" />
                <span className="text-[14px] font-semibold text-[#141413]">{t.shortName}</span>
              </span>
              {picked && isRight && <Check className="h-4 w-4 text-[#146C43]" />}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setRound(makeRound());
              setPicked(null);
            }}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próxima campanha
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 16. O INTRUSO (Odd One Out)
// ============================================================================
interface OddRound {
  prompt: string;
  explanation: string;
  items: { id: string; label: string; sub: string; clubId?: string; isOdd: boolean }[];
}

function makeOddOneOut(): OddRound {
  const mode = Math.floor(Math.random() * 3);
  if (mode === 0) {
    // 3 players who played for club X, 1 who didn't
    const clubs = ["flamengo", "palmeiras", "gremio", "sao-paulo", "corinthians", "santos", "cruzeiro", "fluminense"];
    const cid = clubs[Math.floor(Math.random() * clubs.length)];
    const yes = shuffle(PLAYERS.filter((p) => p.stints.some((s) => s.clubId === cid))).slice(0, 3);
    const no = shuffle(PLAYERS.filter((p) => !p.stints.some((s) => s.clubId === cid)))[0];
    return {
      prompt: "3 destes jogadores têm um clube brasileiro em comum. Quem é o intruso?",
      explanation: `Os outros 3 jogaram pelo ${TEAMS_BY_ID[cid]?.shortName}; ${no.name} não.`,
      items: shuffle([
        ...yes.map((p) => ({ id: p.id, label: p.name, sub: p.position, isOdd: false })),
        { id: no.id, label: no.name, sub: no.position, isOdd: true },
      ]),
    };
  }
  if (mode === 1) {
    // 3 Série A champions (2006–2026) + 1 non-champion
    const ranking = computeAllTimeRanking(getSeasons("serie-a"));
    const champs = shuffle(ranking.filter((r) => r.titles > 0)).slice(0, 3);
    const nonChamp = shuffle(ranking.filter((r) => r.titles === 0 && r.seasonsPlayed >= 5))[0];
    return {
      prompt: "3 destes clubes foram campeões da Série A (2006–2026). Quem é o intruso?",
      explanation: `${TEAMS_BY_ID[nonChamp.teamId]?.shortName} não conquistou a Série A entre 2006 e 2026.`,
      items: shuffle([
        ...champs.map((r) => ({
          id: r.teamId,
          label: TEAMS_BY_ID[r.teamId]?.shortName ?? r.teamId,
          sub: TEAMS_BY_ID[r.teamId]?.state ?? "",
          clubId: r.teamId,
          isOdd: false,
        })),
        {
          id: nonChamp.teamId,
          label: TEAMS_BY_ID[nonChamp.teamId]?.shortName ?? nonChamp.teamId,
          sub: TEAMS_BY_ID[nonChamp.teamId]?.state ?? "",
          clubId: nonChamp.teamId,
          isOdd: true,
        },
      ]),
    };
  }
  // 3 players with same position, 1 different
  const positions: ("ATA" | "MEI" | "GOL" | "ZAG")[] = ["ATA", "MEI", "GOL", "ZAG"];
  const pos = positions[Math.floor(Math.random() * positions.length)];
  const same = shuffle(PLAYERS.filter((p) => p.position === pos)).slice(0, 3);
  const diff = shuffle(PLAYERS.filter((p) => p.position !== pos))[0];
  return {
    prompt: "3 destes jogadores atuam na mesma posição. Quem é o intruso?",
    explanation: `Os outros 3 são ${pos}; ${diff.name} atua como ${diff.position}.`,
    items: shuffle([
      ...same.map((p) => ({ id: p.id, label: p.name, sub: p.nationality, isOdd: false })),
      { id: diff.id, label: diff.name, sub: diff.nationality, isOdd: true },
    ]),
  };
}

export function OddOneOutGame({ onScore }: { onScore: (s: number) => void }) {
  const [round, setRound] = useState(makeOddOneOut);
  const [picked, setPicked] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  const handlePick = (id: string, isOdd: boolean) => {
    if (picked) return;
    setPicked(id);
    if (isOdd) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-medium text-[#141413]">{round.prompt}</p>
        <span className="font-mono shrink-0 text-[12px] text-[#66645E]">
          Seq: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {round.items.map((item) => {
          const team = item.clubId ? TEAMS_BY_ID[item.clubId] : undefined;
          const isChosen = picked === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={!!picked}
              onClick={() => handlePick(item.id, item.isOdd)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-xl border p-4 text-left transition-all",
                !picked
                  ? "border-[#E6E3DB] bg-white hover:border-[#141413]"
                  : item.isOdd
                  ? "border-[#146C43] bg-[#146C43]/10"
                  : isChosen
                  ? "border-[#B91C1C] bg-[#FEE2E2]"
                  : "border-[#EFECE5] bg-white opacity-60"
              )}
            >
              <span className="flex items-center gap-2.5">
                {team && <ClubBadge team={team} size="sm" />}
                <div>
                  <span className="block text-[14px] font-semibold text-[#141413]">
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#8A877F]">{item.sub}</span>
                </div>
              </span>
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#E6E3DB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-[#66645E]">{round.explanation}</p>
          <button
            type="button"
            onClick={() => {
              setRound(makeOddOneOut());
              setPicked(null);
            }}
            className="shrink-0 cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próxima rodada
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 17. TERMO DO BRASILEIRÃO (Club Wordle — 6 Tries)
// ============================================================================
export function ClubWordleGame({ onScore }: { onScore: (s: number) => void }) {
  const pool = useMemo(() => computeAllTimeRanking(getSeasons("serie-a")), []);
  const [target, setTarget] = useState(() => pool[Math.floor(Math.random() * Math.min(28, pool.length))]);
  const [guesses, setGuesses] = useState<typeof pool>([]);
  const [query, setQuery] = useState("");
  const [wins, setWins] = useState(0);

  const targetTeam = TEAMS_BY_ID[target.teamId];
  const won = guesses.some((g) => g.teamId === target.teamId);
  const lost = !won && guesses.length >= 6;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const guessedIds = new Set(guesses.map((g) => g.teamId));
    if (!q) return [];
    return pool
      .filter((r) => {
        if (guessedIds.has(r.teamId)) return false;
        const t = TEAMS_BY_ID[r.teamId];
        return (
          t &&
          (t.name.toLowerCase().includes(q) ||
            t.shortName.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q))
        );
      })
      .slice(0, 6);
  }, [pool, query, guesses]);

  const handleGuess = (row: (typeof pool)[number]) => {
    if (won || lost) return;
    const next = [...guesses, row];
    setGuesses(next);
    setQuery("");
    if (row.teamId === target.teamId) {
      const nextW = wins + 1;
      setWins(nextW);
      onScore(nextW);
    }
  };

  const reset = () => {
    setTarget(pool[Math.floor(Math.random() * Math.min(28, pool.length))]);
    setGuesses([]);
    setQuery("");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Tentativas: <strong>{guesses.length}/6</strong> · Acertos:{" "}
          <strong className="text-[#146C43]">{wins}</strong>
        </span>
        <button
          type="button"
          onClick={reset}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E3DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141413] hover:border-[#141413]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Novo clube secreto
        </button>
      </div>

      {!won && !lost && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chute um clube da Série A (2006–2026)..."
              className="h-10 w-full rounded-xl border border-[#E6E3DB] bg-white pl-9 pr-3 text-[13.5px] text-[#141413] outline-none focus:border-[#141413]"
            />
          </div>
          {suggestions.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {suggestions.map((r) => {
                const t = TEAMS_BY_ID[r.teamId];
                if (!t) return null;
                return (
                  <button
                    key={r.teamId}
                    type="button"
                    onClick={() => handleGuess(r)}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E6E3DB] bg-white px-3 py-2 text-left text-[12.5px] font-medium text-[#141413] hover:border-[#141413]"
                  >
                    <ClubBadge team={t} size="xs" />
                    <span className="truncate">{t.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Guesses feedback table */}
      <div className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        <div className="grid grid-cols-5 border-b border-[#EFECE5] bg-[#F7F6F2] px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#8A877F]">
          <span>Clube</span>
          <span className="text-center">Estado</span>
          <span className="text-center">Região</span>
          <span className="text-center">Temp. A</span>
          <span className="text-center">Títulos A</span>
        </div>
        <div className="divide-y divide-[#EFECE5]">
          {guesses.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-[#8A877F]">
              Faça seu primeiro chute para receber as pistas de Estado, Região, Temporadas e Títulos.
            </div>
          ) : (
            guesses.map((g) => {
              const gt = TEAMS_BY_ID[g.teamId];
              if (!gt || !targetTeam) return null;
              const sameState = gt.state === targetTeam.state;
              const gReg = REGION_BY_UF[gt.state] ?? "Outra";
              const tReg = REGION_BY_UF[targetTeam.state] ?? "Outra";
              const sameReg = gReg === tReg;
              const sameSeasons = g.seasonsPlayed === target.seasonsPlayed;
              const sameTitles = g.titles === target.titles;

              return (
                <div
                  key={g.teamId}
                  className="grid grid-cols-5 items-center gap-2 px-3 py-2.5 text-[12px]"
                >
                  <span className="flex items-center gap-2 font-semibold text-[#141413]">
                    <ClubBadge team={gt} size="xs" />
                    <span className="truncate">{gt.shortName}</span>
                  </span>
                  <span
                    className={cn(
                      "flex justify-center rounded-md py-1 font-mono font-semibold",
                      sameState ? "bg-[#146C43]/15 text-[#146C43]" : "bg-[#F2F0EA] text-[#66645E]"
                    )}
                  >
                    <StateFlag state={gt.state} size="xs" />
                  </span>
                  <span
                    className={cn(
                      "rounded-md py-1 text-center font-mono text-[11px] font-semibold",
                      sameReg ? "bg-[#146C43]/15 text-[#146C43]" : "bg-[#F2F0EA] text-[#66645E]"
                    )}
                  >
                    {gReg}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center justify-center gap-0.5 rounded-md py-1 font-mono font-semibold",
                      sameSeasons
                        ? "bg-[#146C43]/15 text-[#146C43]"
                        : "bg-[#FEF3C7] text-[#92400E]"
                    )}
                  >
                    {g.seasonsPlayed}
                    {!sameSeasons &&
                      (g.seasonsPlayed < target.seasonsPlayed ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      ))}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center justify-center gap-0.5 rounded-md py-1 font-mono font-semibold",
                      sameTitles
                        ? "bg-[#146C43]/15 text-[#146C43]"
                        : "bg-[#FEF3C7] text-[#92400E]"
                    )}
                  >
                    {g.titles}
                    {!sameTitles &&
                      (g.titles < target.titles ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      ))}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {(won || lost) && targetTeam && (
        <div
          className={cn(
            "flex items-center justify-between rounded-xl border p-4",
            won ? "border-[#146C43] bg-[#146C43]/10" : "border-[#B91C1C] bg-[#FEE2E2]"
          )}
        >
          <div className="flex items-center gap-3">
            <ClubBadge team={targetTeam} size="sm" />
            <div>
              <p className="text-[14px] font-semibold text-[#141413]">
                {won ? `Parabéns! Era ${targetTeam.name}!` : `Fim das tentativas! Era ${targetTeam.name}.`}
              </p>
              <p className="font-mono text-[11px] text-[#66645E]">
                {targetTeam.state} · {target.seasonsPlayed} temporadas · {target.titles} títulos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Jogar novamente
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 18. RELÂMPAGO VERDADEIRO OU FALSO (60s)
// ============================================================================
interface TFStatement {
  text: string;
  isTrue: boolean;
}

export function SpeedTrueFalseGame({ onScore }: { onScore: (s: number) => void }) {
  const statements = useMemo<TFStatement[]>(() => {
    const list: TFStatement[] = [];
    const seasons = getSeasons("serie-a");
    for (const s of seasons) {
      const t = computeStandings(s, s.totalRounds, "cumulative");
      const champ = TEAMS_BY_ID[t[0].teamId];
      const runner = TEAMS_BY_ID[t[1].teamId];
      if (champ && runner) {
        list.push({
          text: `${champ.shortName} foi campeão da Série A de ${s.year} com ${t[0].points} pontos.`,
          isTrue: true,
        });
        list.push({
          text: `${runner.shortName} foi campeão da Série A de ${s.year}.`,
          isTrue: false,
        });
      }
    }
    for (const sc of TOP_SCORERS_SERIE_A) {
      const top = sc.scorers[0];
      list.push({
        text: `${top.name} foi artilheiro da Série A em ${sc.year} com ${top.goals} gols.`,
        isTrue: true,
      });
      list.push({
        text: `${top.name} marcou ${top.goals + 6} gols na artilharia da Série A de ${sc.year}.`,
        isTrue: false,
      });
    }
    for (const tr of TRANSFERS.slice(0, 12)) {
      list.push({
        text: `A transferência de ${tr.playerName} para o ${tr.toClub} (${tr.year}) ultrapassa R$ ${formatDecimal(
          tr.adjustedBrlMillions - 20,
          0
        )} mi corrigidos pelo IPCA.`,
        isTrue: true,
      });
    }
    return shuffle(list);
  }, []);

  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const start = () => {
    setScore(0);
    setTimeLeft(60);
    setIdx(Math.floor(Math.random() * statements.length));
    setFinished(false);
    setRunning(true);
  };

  const answer = (val: boolean) => {
    if (!running) return;
    const cur = statements[idx % statements.length];
    if (cur.isTrue === val) {
      const nextScore = score + 1;
      setScore(nextScore);
      onScore(nextScore);
    }
    setIdx((i) => (i + 1) % statements.length);
  };

  const current = statements[idx % statements.length];

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between rounded-xl border border-[#E6E3DB] bg-white px-4 py-3">
        <span className="font-mono inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#141413]">
          <Timer className="h-4 w-4 text-[#146C43]" />
          {timeLeft}s
        </span>
        <span className="font-mono text-[13px] text-[#66645E]">
          Acertos: <strong className="text-[#146C43]">{score}</strong>
        </span>
      </div>

      {!running && !finished ? (
        <div className="rounded-2xl border border-[#E6E3DB] bg-white p-8 text-center">
          <h3 className="font-serif text-[26px] font-medium text-[#141413]">
            Desafio Relâmpago · 60 segundos
          </h3>
          <p className="mt-2 text-[13.5px] text-[#66645E]">
            Responda o máximo de afirmações verdadeiras ou falsas geradas direto da nossa base de
            2006 a 2026.
          </p>
          <button
            type="button"
            onClick={start}
            className="mt-5 cursor-pointer rounded-lg bg-[#141413] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF9F6] hover:bg-[#2E2D2A]"
          >
            Começar cronômetro
          </button>
        </div>
      ) : finished ? (
        <div className="rounded-2xl border border-[#146C43] bg-[#146C43]/10 p-8 text-center">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#146C43]">
            Tempo esgotado
          </span>
          <div className="font-serif tabular-nums mt-2 text-[48px] font-medium leading-none text-[#141413]">
            {score} acertos
          </div>
          <button
            type="button"
            onClick={start}
            className="mt-5 cursor-pointer rounded-lg bg-[#141413] px-5 py-2.5 text-[13px] font-medium text-[#FAF9F6]"
          >
            Jogar novamente
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E6E3DB] bg-white p-7 text-center">
            <p className="font-serif text-[22px] font-medium leading-snug text-[#141413]">
              {current?.text}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => answer(true)}
              className="cursor-pointer rounded-xl border border-[#146C43] bg-[#146C43]/10 py-4 text-[15px] font-semibold text-[#146C43] transition-colors hover:bg-[#146C43] hover:text-white"
            >
              Verdadeiro
            </button>
            <button
              type="button"
              onClick={() => answer(false)}
              className="cursor-pointer rounded-xl border border-[#B91C1C] bg-[#FEE2E2] py-4 text-[15px] font-semibold text-[#B91C1C] transition-colors hover:bg-[#B91C1C] hover:text-white"
            >
              Falso
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

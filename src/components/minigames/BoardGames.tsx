"use client";

import { useMemo, useState } from "react";
import { Check, RefreshCw, Search, X } from "lucide-react";
import { TEAMS_BY_ID } from "@/lib/data-loader";
import {
  findTeammateOverlap,
  formatMonthYear,
  getPlayersInBothClubs,
  playerPlayedForClub,
  PLAYERS,
} from "@/lib/players-data";
import type { PlayerRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ClubBadge } from "../ClubBadge";

const MAJOR_CLUBS = [
  "flamengo",
  "palmeiras",
  "gremio",
  "internacional",
  "sao-paulo",
  "corinthians",
  "santos",
  "atletico-mg",
  "cruzeiro",
  "fluminense",
  "vasco",
  "botafogo",
  "athletico-pr",
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================================
// 1. TIKI-TAKA-TOE (3x3 Club x Club Grid)
// ============================================================================
function generateSolvableBoard(): { rows: string[]; cols: string[] } {
  for (let attempt = 0; attempt < 250; attempt++) {
    const picked = shuffle(MAJOR_CLUBS).slice(0, 6);
    const rows = picked.slice(0, 3);
    const cols = picked.slice(3, 6);
    let ok = true;
    for (const r of rows) {
      for (const c of cols) {
        if (getPlayersInBothClubs(r, c).length === 0) {
          ok = false;
          break;
        }
      }
      if (!ok) break;
    }
    if (ok) return { rows, cols };
  }
  return {
    rows: ["flamengo", "sao-paulo", "cruzeiro"],
    cols: ["fluminense", "gremio", "santos"],
  };
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function TikiTakaToeGame({ onScore }: { onScore: (s: number) => void }) {
  const [board, setBoard] = useState(() => generateSolvableBoard());
  const [mode, setMode] = useState<"solo" | "2p">("solo");
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [cells, setCells] = useState<({ player: PlayerRecord; mark: "X" | "O" } | null)[]>(
    Array(9).fill(null)
  );
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const usedIds = useMemo(
    () => new Set(cells.filter(Boolean).map((c) => c!.player.id)),
    [cells]
  );

  const winner = useMemo(() => {
    if (mode !== "2p") return null;
    for (const [a, b, c] of WIN_LINES) {
      if (cells[a] && cells[b] && cells[c] && cells[a]!.mark === cells[b]!.mark && cells[a]!.mark === cells[c]!.mark) {
        return cells[a]!.mark;
      }
    }
    return null;
  }, [cells, mode]);

  const filledCount = cells.filter(Boolean).length;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PLAYERS.filter((p) => !usedIds.has(p.id)).slice(0, 8);
    return PLAYERS.filter(
      (p) =>
        !usedIds.has(p.id) &&
        (p.name.toLowerCase().includes(q) || p.fullName.toLowerCase().includes(q))
    ).slice(0, 8);
  }, [query, usedIds]);

  const reset = () => {
    setBoard(generateSolvableBoard());
    setCells(Array(9).fill(null));
    setSelectedCell(null);
    setTurn("X");
    setFeedback(null);
    setQuery("");
  };

  const handlePickPlayer = (player: PlayerRecord) => {
    if (selectedCell === null || winner) return;
    const r = Math.floor(selectedCell / 3);
    const c = selectedCell % 3;
    const rowClub = board.rows[r];
    const colClub = board.cols[c];
    const valid = playerPlayedForClub(player, rowClub) && playerPlayedForClub(player, colClub);

    if (valid) {
      const next = [...cells];
      next[selectedCell] = { player, mark: mode === "solo" ? "X" : turn };
      setCells(next);
      const count = next.filter(Boolean).length;
      onScore(count);
      setFeedback(`Correto! ${player.name} jogou em ambos os clubes.`);
      setSelectedCell(null);
      setQuery("");
      if (mode === "2p") setTurn((t) => (t === "X" ? "O" : "X"));
    } else {
      setFeedback(
        `${player.name} não jogou por ${TEAMS_BY_ID[rowClub]?.shortName} e ${TEAMS_BY_ID[colClub]?.shortName}.`
      );
      if (mode === "2p") setTurn((t) => (t === "X" ? "O" : "X"));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("solo");
              reset();
            }}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors",
              mode === "solo"
                ? "border-[#141413] bg-[#141413] text-[#FAF9F6]"
                : "border-[#E6E3DB] bg-white text-[#66645E]"
            )}
          >
            Solo (9/9)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("2p");
              reset();
            }}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors",
              mode === "2p"
                ? "border-[#141413] bg-[#141413] text-[#FAF9F6]"
                : "border-[#E6E3DB] bg-white text-[#66645E]"
            )}
          >
            2 Jogadores (X vs O)
          </button>
        </div>

        <div className="flex items-center gap-3">
          {mode === "2p" && !winner && (
            <span className="font-mono text-[12px] font-semibold text-[#141413]">
              Vez do {turn}
            </span>
          )}
          {winner && (
            <span className="font-mono rounded-md bg-[#146C43]/10 px-2.5 py-1 text-[12px] font-semibold text-[#146C43]">
              Jogador {winner} venceu!
            </span>
          )}
          {mode === "solo" && (
            <span className="font-mono text-[12px] text-[#66645E]">{filledCount}/9 células</span>
          )}
          <button
            type="button"
            onClick={reset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E3DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141413] hover:border-[#141413]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Novo tabuleiro
          </button>
        </div>
      </div>

      {/* 3x3 Grid */}
      <div className="mx-auto max-w-xl">
        <div className="grid grid-cols-4 gap-2">
          <div />
          {board.cols.map((cid) => {
            const t = TEAMS_BY_ID[cid];
            return (
              <div
                key={cid}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#EFECE5] bg-[#F7F6F2] p-2.5 text-center"
              >
                {t && <ClubBadge team={t} size="sm" />}
                <span className="font-mono text-[10.5px] font-semibold text-[#141413]">
                  {t?.shortName}
                </span>
              </div>
            );
          })}

          {board.rows.map((rid, rIdx) => {
            const rt = TEAMS_BY_ID[rid];
            return (
              <div key={rid} className="contents">
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#EFECE5] bg-[#F7F6F2] p-2.5 text-center">
                  {rt && <ClubBadge team={rt} size="sm" />}
                  <span className="font-mono text-[10.5px] font-semibold text-[#141413]">
                    {rt?.shortName}
                  </span>
                </div>
                {[0, 1, 2].map((cIdx) => {
                  const idx = rIdx * 3 + cIdx;
                  const cell = cells[idx];
                  const active = selectedCell === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!!cell || !!winner}
                      onClick={() => {
                        setSelectedCell(idx);
                        setFeedback(null);
                      }}
                      className={cn(
                        "flex min-h-[86px] cursor-pointer flex-col items-center justify-center rounded-xl border p-2 text-center transition-all",
                        cell
                          ? cell.mark === "X"
                            ? "border-[#146C43] bg-[#146C43]/10"
                            : "border-[#92400E] bg-[#FEF3C7]"
                          : active
                          ? "border-[#141413] bg-[#FAF9F6] ring-1 ring-[#141413]"
                          : "border-[#E6E3DB] bg-white hover:border-[#141413]/40"
                      )}
                    >
                      {cell ? (
                        <>
                          {mode === "2p" && (
                            <span className="font-mono text-[10px] font-bold text-[#66645E]">
                              {cell.mark}
                            </span>
                          )}
                          <span className="text-[12px] font-semibold leading-tight text-[#141413]">
                            {cell.player.name}
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-[11px] text-[#9A978F]">
                          {active ? "Escolher..." : "+"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Player Picker when cell selected */}
      {selectedCell !== null && !winner && (
        <div className="mx-auto max-w-xl rounded-xl border border-[#E6E3DB] bg-white p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold text-[#141413]">
              {TEAMS_BY_ID[board.rows[Math.floor(selectedCell / 3)]]?.shortName} ×{" "}
              {TEAMS_BY_ID[board.cols[selectedCell % 3]]?.shortName}
            </span>
            <button
              type="button"
              onClick={() => setSelectedCell(null)}
              className="cursor-pointer text-[#8A877F] hover:text-[#141413]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Digite o nome do jogador..."
              autoFocus
              className="h-9 w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] pl-8 pr-3 text-[13px] text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
            />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {suggestions.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePickPlayer(p)}
                className="cursor-pointer truncate rounded-lg border border-[#EFECE5] bg-[#FAF9F6] px-2.5 py-2 text-left text-[12px] font-medium text-[#141413] transition-colors hover:border-[#141413] hover:bg-white"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {feedback && (
        <p className="text-center font-mono text-[12px] text-[#66645E]">{feedback}</p>
      )}
    </div>
  );
}

// ============================================================================
// 2. GRADE IMACULADA (Club x Criterion 3x3, 9 attempts)
// ============================================================================
interface GridCriterion {
  id: string;
  label: string;
  test: (p: PlayerRecord) => boolean;
}

const GRID_CRITERIA: GridCriterion[] = [
  { id: "goals50", label: "50+ gols", test: (p) => p.goals >= 50 },
  { id: "champ", label: "Campeão Série A", test: (p) => p.titles >= 1 },
  { id: "assists25", label: "25+ assist.", test: (p) => p.assists >= 25 },
  { id: "ata", label: "Atacante", test: (p) => p.position === "ATA" },
  { id: "mei", label: "Meia", test: (p) => p.position === "MEI" },
  { id: "award", label: "Teve prêmio", test: (p) => p.awards.length > 0 },
];

function generateImmaculate(): { rows: string[]; cols: GridCriterion[] } {
  for (let i = 0; i < 120; i++) {
    const rows = shuffle(MAJOR_CLUBS.slice(0, 10)).slice(0, 3);
    const cols = shuffle(GRID_CRITERIA).slice(0, 3);
    let ok = true;
    for (const r of rows) {
      for (const c of cols) {
        if (!PLAYERS.some((p) => playerPlayedForClub(p, r) && c.test(p))) {
          ok = false;
          break;
        }
      }
      if (!ok) break;
    }
    if (ok) return { rows, cols };
  }
  return {
    rows: ["flamengo", "palmeiras", "fluminense"],
    cols: [GRID_CRITERIA[0], GRID_CRITERIA[1], GRID_CRITERIA[3]],
  };
}

export function ImmaculateGridGame({ onScore }: { onScore: (s: number) => void }) {
  const [grid, setGrid] = useState(() => generateImmaculate());
  const [cells, setCells] = useState<(PlayerRecord | null)[]>(Array(9).fill(null));
  const [attemptsLeft, setAttemptsLeft] = useState(9);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const used = useMemo(() => new Set(cells.filter(Boolean).map((p) => p!.id)), [cells]);
  const score = cells.filter(Boolean).length;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLAYERS.filter(
      (p) => !used.has(p.id) && (!q || p.name.toLowerCase().includes(q))
    ).slice(0, 8);
  }, [query, used]);

  const reset = () => {
    setGrid(generateImmaculate());
    setCells(Array(9).fill(null));
    setAttemptsLeft(9);
    setSelected(null);
    setQuery("");
    setMsg(null);
  };

  const handleGuess = (p: PlayerRecord) => {
    if (selected === null || attemptsLeft <= 0) return;
    const r = Math.floor(selected / 3);
    const c = selected % 3;
    const ok = playerPlayedForClub(p, grid.rows[r]) && grid.cols[c].test(p);
    setAttemptsLeft((a) => a - 1);
    if (ok) {
      const next = [...cells];
      next[selected] = p;
      setCells(next);
      onScore(next.filter(Boolean).length);
      setMsg(`Acertou! ${p.name} cumpre os dois critérios.`);
      setSelected(null);
      setQuery("");
    } else {
      setMsg(`Errou! ${p.name} não preenche esta célula.`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono flex items-center gap-3 text-[12px]">
          <span className="font-semibold text-[#146C43]">{score}/9 acertos</span>
          <span className="text-[#8A877F]">·</span>
          <span className="text-[#66645E]">{attemptsLeft} tentativas restantes</span>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E3DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141413] hover:border-[#141413]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Nova grade
        </button>
      </div>

      <div className="mx-auto max-w-xl">
        <div className="grid grid-cols-4 gap-2">
          <div />
          {grid.cols.map((col) => (
            <div
              key={col.id}
              className="flex items-center justify-center rounded-xl border border-[#EFECE5] bg-[#F7F6F2] p-2.5 text-center font-mono text-[11px] font-semibold text-[#141413]"
            >
              {col.label}
            </div>
          ))}
          {grid.rows.map((rid, rIdx) => {
            const rt = TEAMS_BY_ID[rid];
            return (
              <div key={rid} className="contents">
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#EFECE5] bg-[#F7F6F2] p-2.5 text-center">
                  {rt && <ClubBadge team={rt} size="sm" />}
                  <span className="font-mono text-[10.5px] font-semibold text-[#141413]">
                    {rt?.shortName}
                  </span>
                </div>
                {[0, 1, 2].map((cIdx) => {
                  const idx = rIdx * 3 + cIdx;
                  const p = cells[idx];
                  const active = selected === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!!p || attemptsLeft <= 0}
                      onClick={() => setSelected(idx)}
                      className={cn(
                        "flex min-h-[82px] cursor-pointer flex-col items-center justify-center rounded-xl border p-2 text-center transition-all",
                        p
                          ? "border-[#146C43] bg-[#146C43]/10"
                          : active
                          ? "border-[#141413] bg-[#FAF9F6] ring-1 ring-[#141413]"
                          : "border-[#E6E3DB] bg-white hover:border-[#141413]/40"
                      )}
                    >
                      {p ? (
                        <span className="text-[12px] font-semibold text-[#141413]">{p.name}</span>
                      ) : (
                        <span className="font-mono text-[11px] text-[#9A978F]">+</span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {selected !== null && attemptsLeft > 0 && (
        <div className="mx-auto max-w-xl rounded-xl border border-[#E6E3DB] bg-white p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar jogador..."
              autoFocus
              className="h-9 w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] pl-8 pr-3 text-[13px] text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
            />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {suggestions.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleGuess(p)}
                className="cursor-pointer truncate rounded-lg border border-[#EFECE5] bg-[#FAF9F6] px-2.5 py-2 text-left text-[12px] font-medium text-[#141413] hover:border-[#141413]"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {msg && <p className="text-center font-mono text-[12px] text-[#66645E]">{msg}</p>}
    </div>
  );
}

// ============================================================================
// 3. LINHA DO TEMPO (Career Path — Guess the Player)
// ============================================================================
export function CareerPathGame({ onScore }: { onScore: (s: number) => void }) {
  const pool = useMemo(() => PLAYERS.filter((p) => p.stints.length >= 3), []);
  const [target, setTarget] = useState<PlayerRecord>(
    () => pool[Math.floor(Math.random() * pool.length)]
  );
  const [revealed, setRevealed] = useState(2);
  const [streak, setStreak] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [tries, setTries] = useState(0);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return PLAYERS.filter(
      (p) => p.name.toLowerCase().includes(q) || p.fullName.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  const nextRound = () => {
    setTarget(pool[Math.floor(Math.random() * pool.length)]);
    setRevealed(2);
    setQuery("");
    setStatus("playing");
    setTries(0);
  };

  const handleGuess = (p: PlayerRecord) => {
    if (status !== "playing") return;
    if (p.id === target.id) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      onScore(nextStreak);
      setStatus("won");
      setRevealed(target.stints.length);
    } else {
      const nextTries = tries + 1;
      setTries(nextTries);
      setRevealed((r) => Math.min(target.stints.length, r + 1));
      setQuery("");
      if (nextTries >= 5) {
        setStatus("lost");
        setStreak(0);
        setRevealed(target.stints.length);
      }
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência: <strong className="text-[#146C43]">{streak}</strong> · Tentativas:{" "}
          <strong>{tries}/5</strong>
        </span>
        <button
          type="button"
          onClick={nextRound}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E3DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141413] hover:border-[#141413]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Pular / Próximo
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-white">
        <div className="flex items-center justify-between border-b border-[#EFECE5] bg-[#F7F6F2] px-4 py-2.5">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#66645E]">
            Clubes por mês e ano
          </span>
          <span className="font-mono text-[11px] text-[#8A877F]">
            Posição: {target.position} · {target.nationality}
          </span>
        </div>
        <div className="divide-y divide-[#EFECE5]">
          {target.stints.slice(0, revealed).map((st, i) => {
            const t = st.clubId ? TEAMS_BY_ID[st.clubId] : undefined;
            return (
              <div key={`${st.clubName}-${i}`} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2.5">
                  {t ? (
                    <ClubBadge team={t} size="xs" />
                  ) : (
                    <span className="font-mono rounded bg-[#F2F0EA] px-1.5 py-0.5 text-[9.5px] text-[#66645E]">
                      EXT
                    </span>
                  )}
                  <span className="text-[13.5px] font-medium text-[#141413]">{st.clubName}</span>
                </div>
                <span className="font-mono tabular-nums text-[11.5px] text-[#66645E]">
                  {formatMonthYear(st.from)} → {formatMonthYear(st.to)}
                </span>
              </div>
            );
          })}
          {revealed < target.stints.length && (
            <div className="px-4 py-2.5 text-center font-mono text-[11px] text-[#8A877F]">
              + {target.stints.length - revealed} passagem(ns) oculta(s)
            </div>
          )}
        </div>
      </div>

      {status === "playing" ? (
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A877F]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Quem é este jogador?"
              className="h-10 w-full rounded-xl border border-[#E6E3DB] bg-white pl-9 pr-3 text-[13.5px] text-[#141413] outline-none focus:border-[#141413]"
            />
          </div>
          {suggestions.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {suggestions.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleGuess(p)}
                  className="cursor-pointer rounded-lg border border-[#E6E3DB] bg-white px-3 py-2 text-left text-[12.5px] font-medium text-[#141413] hover:border-[#141413]"
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div
          className={cn(
            "flex items-center justify-between rounded-xl border p-4",
            status === "won"
              ? "border-[#146C43] bg-[#146C43]/10"
              : "border-[#B91C1C] bg-[#FEE2E2]"
          )}
        >
          <div>
            <p className="text-[14px] font-semibold text-[#141413]">
              {status === "won" ? `Acertou! Era ${target.name}.` : `Fim! Era ${target.name}.`}
            </p>
            <p className="font-mono text-[11.5px] text-[#66645E]">
              {target.goals} gols · {target.assists} assist. · {target.matches} jogos
            </p>
          </div>
          <button
            type="button"
            onClick={nextRound}
            className="cursor-pointer rounded-lg bg-[#141413] px-3.5 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próximo jogador
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. CONEXÃO DE ELENCO (Jogaram Juntos no Mesmo Mês/Ano?)
// ============================================================================
function pickTeammatePair(): { p1: PlayerRecord; p2: PlayerRecord } {
  const wantOverlap = Math.random() < 0.5;
  for (let i = 0; i < 200; i++) {
    const p1 = PLAYERS[Math.floor(Math.random() * PLAYERS.length)];
    const p2 = PLAYERS[Math.floor(Math.random() * PLAYERS.length)];
    if (p1.id === p2.id) continue;
    const overlap = findTeammateOverlap(p1, p2);
    if (wantOverlap && overlap) return { p1, p2 };
    if (!wantOverlap && !overlap) return { p1, p2 };
  }
  return { p1: PLAYERS[0], p2: PLAYERS[1] };
}

export function TeammateCheckGame({ onScore }: { onScore: (s: number) => void }) {
  const [pair, setPair] = useState(() => pickTeammatePair());
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [streak, setStreak] = useState(0);

  const overlap = useMemo(() => findTeammateOverlap(pair.p1, pair.p2), [pair]);
  const isCorrect = answer !== null && answer === Boolean(overlap);

  const handleAnswer = (guessYes: boolean) => {
    if (answer !== null) return;
    setAnswer(guessYes);
    if (guessYes === Boolean(overlap)) {
      const next = streak + 1;
      setStreak(next);
      onScore(next);
    } else {
      setStreak(0);
    }
  };

  const next = () => {
    setPair(pickTeammatePair());
    setAnswer(null);
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#66645E]">
          Sequência atual: <strong className="text-[#146C43]">{streak}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[pair.p1, pair.p2].map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-[#E6E3DB] bg-white p-5 text-center"
          >
            <span className="font-mono rounded bg-[#F2F0EA] px-2 py-0.5 text-[10px] font-semibold text-[#66645E]">
              {p.position} · {p.nationality}
            </span>
            <h3 className="font-serif mt-2.5 text-[24px] font-medium text-[#141413]">
              {p.name}
            </h3>
            <p className="font-mono mt-1 text-[11px] text-[#8A877F]">Nasc. {p.birthYear}</p>
          </div>
        ))}
      </div>

      <p className="text-center text-[14px] font-medium text-[#141413]">
        Eles jogaram juntos no mesmo clube no mesmo período?
      </p>

      {answer === null ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleAnswer(true)}
            className="cursor-pointer rounded-xl border border-[#E6E3DB] bg-white py-3.5 text-[14px] font-semibold text-[#146C43] transition-colors hover:border-[#146C43] hover:bg-[#146C43]/10"
          >
            Sim, jogaram juntos
          </button>
          <button
            type="button"
            onClick={() => handleAnswer(false)}
            className="cursor-pointer rounded-xl border border-[#E6E3DB] bg-white py-3.5 text-[14px] font-semibold text-[#B91C1C] transition-colors hover:border-[#B91C1C] hover:bg-[#FEE2E2]"
          >
            Não jogaram juntos
          </button>
        </div>
      ) : (
        <div
          className={cn(
            "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
            isCorrect ? "border-[#146C43] bg-[#146C43]/10" : "border-[#B91C1C] bg-[#FEE2E2]"
          )}
        >
          <div>
            <p className="text-[14px] font-semibold text-[#141413]">
              {isCorrect ? "Acertou!" : "Errou!"}
            </p>
            <p className="font-mono mt-0.5 text-[11.5px] text-[#66645E]">
              {overlap
                ? `Jogaram juntos no ${overlap.clubName} (${formatMonthYear(
                    overlap.from
                  )} → ${formatMonthYear(overlap.to)}).`
                : "Não há sobreposição de clube e período registrada entre os dois."}
            </p>
          </div>
          <button
            type="button"
            onClick={next}
            className="shrink-0 cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próximo par
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. CLUBE EM COMUM (3 Jogadores -> Qual clube os une?)
// ============================================================================
function pickClubLinkRound(): { clubId: string; players: PlayerRecord[]; options: string[] } {
  const candidates = MAJOR_CLUBS.filter(
    (cid) => PLAYERS.filter((p) => playerPlayedForClub(p, cid)).length >= 3
  );
  const clubId = candidates[Math.floor(Math.random() * candidates.length)];
  const clubPlayers = shuffle(PLAYERS.filter((p) => playerPlayedForClub(p, clubId))).slice(0, 3);
  const distractors = shuffle(
    candidates.filter(
      (cid) =>
        cid !== clubId &&
        !clubPlayers.every((p) => playerPlayedForClub(p, cid))
    )
  ).slice(0, 3);
  return {
    clubId,
    players: clubPlayers,
    options: shuffle([clubId, ...distractors]),
  };
}

export function ClubLinkGame({ onScore }: { onScore: (s: number) => void }) {
  const [round, setRound] = useState(() => pickClubLinkRound());
  const [picked, setPicked] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  const handlePick = (cid: string) => {
    if (picked) return;
    setPicked(cid);
    if (cid === round.clubId) {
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

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {round.players.map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-[#E6E3DB] bg-white p-4 text-center"
          >
            <span className="font-mono text-[10px] uppercase text-[#8A877F]">{p.position}</span>
            <p className="font-serif mt-1 text-[20px] font-medium text-[#141413]">{p.name}</p>
          </div>
        ))}
      </div>

      <p className="text-center text-[13.5px] font-medium text-[#66645E]">
        Qual clube brasileiro os três defenderam?
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        {round.options.map((cid) => {
          const t = TEAMS_BY_ID[cid];
          if (!t) return null;
          const isRight = cid === round.clubId;
          const isChosen = picked === cid;
          return (
            <button
              key={cid}
              type="button"
              disabled={!!picked}
              onClick={() => handlePick(cid)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all",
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
              setRound(pickClubLinkRound());
              setPicked(null);
            }}
            className="cursor-pointer rounded-lg bg-[#141413] px-4 py-2 text-[12.5px] font-medium text-[#FAF9F6]"
          >
            Próximo trio
          </button>
        </div>
      )}
    </div>
  );
}

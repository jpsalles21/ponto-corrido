"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SegmentedControl, type SegmentedOption } from "../SegmentedControl";
import {
  CareerPathGame,
  ClubLinkGame,
  ImmaculateGridGame,
  TeammateCheckGame,
  TikiTakaToeGame,
} from "./BoardGames";
import {
  AssistsDuelGame,
  GoalsDuelGame,
  PointsDuelGame,
  TransferDuelGame,
  TrophyDuelGame,
} from "./DuelGames";
import {
  CampaignDetectiveGame,
  ClubWordleGame,
  GuessYearTableGame,
  MatchResultQuizGame,
  OddOneOutGame,
  SpeedTrueFalseGame,
  WhoWasTopScorerGame,
  ZoneClassifierGame,
} from "./QuizGames";

type GameCategory = "all" | "board" | "duel" | "quiz";

interface GameDef {
  id: string;
  number: string;
  title: string;
  tagline: string;
  category: Exclude<GameCategory, "all">;
  badge: string;
  scoreUnit: string;
}

const GAMES: GameDef[] = [
  // Board & Career (5)
  {
    id: "tiki-taka-toe",
    number: "01",
    title: "Tiki-Taka-Toe",
    tagline: "Jogo da velha 3×3 cruzando clubes: encontre jogadores que vestiram as duas camisas.",
    category: "board",
    badge: "Tabuleiro · 1P ou 2P",
    scoreUnit: "células",
  },
  {
    id: "immaculate-grid",
    number: "02",
    title: "Grade Imaculada 3×3",
    tagline: "Cruze clubes com marcas históricas (50+ gols, campeão, artilheiro) em até 9 tentativas.",
    category: "board",
    badge: "Tabuleiro · 9 chutes",
    scoreUnit: "acertos",
  },
  {
    id: "career-path",
    number: "03",
    title: "Linha do Tempo",
    tagline: "Adivinhe o jogador pela sequência de clubes com mês e ano de cada passagem.",
    category: "board",
    badge: "Carreira · 5 chutes",
    scoreUnit: "seq.",
  },
  {
    id: "teammate-check",
    number: "04",
    title: "Conexão de Elenco",
    tagline: "Dois jogadores, uma pergunta: eles jogaram juntos no mesmo clube e período?",
    category: "board",
    badge: "Mês/Ano · Sim/Não",
    scoreUnit: "seq.",
  },
  {
    id: "club-link",
    number: "05",
    title: "Clube em Comum",
    tagline: "Três jogadores na tela — descubra qual camisa brasileira une o trio.",
    category: "board",
    badge: "Associação",
    scoreUnit: "seq.",
  },

  // Duels (5)
  {
    id: "higher-lower-goals",
    number: "06",
    title: "Maior ou Menor: Gols",
    tagline: "Duelo infinito entre goleadores: quem marcou mais gols no Brasileirão?",
    category: "duel",
    badge: "Duelo · Gols",
    scoreUnit: "seq.",
  },
  {
    id: "higher-lower-assists",
    number: "07",
    title: "Maior ou Menor: Assistências",
    tagline: "Quem serviu mais companheiros na era dos pontos corridos?",
    category: "duel",
    badge: "Duelo · Garçons",
    scoreUnit: "seq.",
  },
  {
    id: "higher-lower-points",
    number: "08",
    title: "Maior ou Menor: Pontos",
    tagline: "Compare dois clubes na tabela histórica da Série A (2006–2026).",
    category: "duel",
    badge: "Duelo · Clubes",
    scoreUnit: "seq.",
  },
  {
    id: "transfer-duel",
    number: "09",
    title: "Duelo de Transferências (IPCA)",
    tagline: "Qual negociação custou mais caro corrigida pela inflação para 2026?",
    category: "duel",
    badge: "Mercado · Inflação",
    scoreUnit: "seq.",
  },
  {
    id: "trophy-duel",
    number: "10",
    title: "Duelo de Troféus",
    tagline: "Qual clube soma mais taças nacionais e internacionais na galeria?",
    category: "duel",
    badge: "Galeria · Taças",
    scoreUnit: "seq.",
  },

  // Quiz & Tables (8)
  {
    id: "guess-year-table",
    number: "11",
    title: "Adivinhe o Ano pela Tabela",
    tagline: "Veja o G4 e o Z4 de uma edição misteriosa da Série A e crave o ano exato.",
    category: "quiz",
    badge: "Tabelas · 2006–2026",
    scoreUnit: "seq.",
  },
  {
    id: "who-was-top-scorer",
    number: "12",
    title: "Quem Foi o Artilheiro?",
    tagline: "Dado o ano, o clube e os gols marcados, acerte quem levou a chuteira de ouro.",
    category: "quiz",
    badge: "Artilharia",
    scoreUnit: "seq.",
  },
  {
    id: "match-result-quiz",
    number: "13",
    title: "Qual Foi o Resultado?",
    tagline: "Confrontos reais da nossa base de 2006–2026: mandante, empate ou visitante?",
    category: "quiz",
    badge: "Jogos Reais",
    scoreUnit: "seq.",
  },
  {
    id: "zone-classifier",
    number: "14",
    title: "Campeão, G4, Meio ou Z4?",
    tagline: "Dado um clube e uma edição, classifique em qual zona da tabela ele terminou.",
    category: "quiz",
    badge: "Classificação",
    scoreUnit: "seq.",
  },
  {
    id: "campaign-detective",
    number: "15",
    title: "Detetive de Campanha",
    tagline: "Apenas os números (Pts, V-E-D, GP, GC) e o ano — descubra qual clube foi.",
    category: "quiz",
    badge: "Estatística",
    scoreUnit: "seq.",
  },
  {
    id: "odd-one-out",
    number: "16",
    title: "O Intruso",
    tagline: "Quatro clubes ou jogadores — três compartilham um critério real, ache o diferente.",
    category: "quiz",
    badge: "Lógica",
    scoreUnit: "seq.",
  },
  {
    id: "club-wordle",
    number: "17",
    title: "Termo do Brasileirão",
    tagline: "Descubra o clube secreto em 6 chutes com pistas de Estado, Região, Temp. e Títulos.",
    category: "quiz",
    badge: "Wordle · 6 chutes",
    scoreUnit: "acertos",
  },
  {
    id: "speed-true-false",
    number: "18",
    title: "Relâmpago V ou F (60s)",
    tagline: "60 segundos para responder o máximo de afirmações geradas direto da base.",
    category: "quiz",
    badge: "Velocidade · 60s",
    scoreUnit: "acertos",
  },
];

const CATEGORY_OPTIONS: SegmentedOption<GameCategory>[] = [
  { value: "all", label: "Todos (18)" },
  { value: "board", label: "Tabuleiro & Carreira (5)" },
  { value: "duel", label: "Duelos (5)" },
  { value: "quiz", label: "Quiz & Tabelas (8)" },
];

const STORAGE_KEY = "ponto-corrido-minigames-best-v1";

export function MiniGamesHub() {
  const [category, setCategory] = useState<GameCategory>("all");
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [bestScores, setBestScores] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setBestScores(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  const recordScore = (gameId: string, score: number) => {
    setBestScores((prev) => {
      if ((prev[gameId] ?? 0) >= score) return prev;
      const next = { ...prev, [gameId]: score };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeGame = GAMES.find((g) => g.id === activeGameId) ?? null;
  const visibleGames =
    category === "all" ? GAMES : GAMES.filter((g) => g.category === category);

  const renderGame = (id: string) => {
    const onScore = (s: number) => recordScore(id, s);
    switch (id) {
      case "tiki-taka-toe":
        return <TikiTakaToeGame onScore={onScore} />;
      case "immaculate-grid":
        return <ImmaculateGridGame onScore={onScore} />;
      case "career-path":
        return <CareerPathGame onScore={onScore} />;
      case "teammate-check":
        return <TeammateCheckGame onScore={onScore} />;
      case "club-link":
        return <ClubLinkGame onScore={onScore} />;
      case "higher-lower-goals":
        return <GoalsDuelGame onScore={onScore} />;
      case "higher-lower-assists":
        return <AssistsDuelGame onScore={onScore} />;
      case "higher-lower-points":
        return <PointsDuelGame onScore={onScore} />;
      case "transfer-duel":
        return <TransferDuelGame onScore={onScore} />;
      case "trophy-duel":
        return <TrophyDuelGame onScore={onScore} />;
      case "guess-year-table":
        return <GuessYearTableGame onScore={onScore} />;
      case "who-was-top-scorer":
        return <WhoWasTopScorerGame onScore={onScore} />;
      case "match-result-quiz":
        return <MatchResultQuizGame onScore={onScore} />;
      case "zone-classifier":
        return <ZoneClassifierGame onScore={onScore} />;
      case "campaign-detective":
        return <CampaignDetectiveGame onScore={onScore} />;
      case "odd-one-out":
        return <OddOneOutGame onScore={onScore} />;
      case "club-wordle":
        return <ClubWordleGame onScore={onScore} />;
      case "speed-true-false":
        return <SpeedTrueFalseGame onScore={onScore} />;
      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      <AnimatePresence mode="wait">
        {activeGame ? (
          <motion.div
            key={`game-${activeGame.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveGameId(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#66645E] transition-colors hover:text-[#141413]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar para os 18 minijogos
              </button>

              {bestScores[activeGame.id] !== undefined && (
                <span className="font-mono rounded-md border border-[#E6E3DB] bg-white px-2.5 py-1 text-[11.5px] text-[#66645E]">
                  Seu recorde:{" "}
                  <strong className="text-[#146C43]">
                    {bestScores[activeGame.id]} {activeGame.scoreUnit}
                  </strong>
                </span>
              )}
            </div>

            <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
              <div className="h-[3px] w-full bg-[#146C43]" />
              <div className="border-b border-[#EFECE5] px-5 py-5 sm:px-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#8A877F]">
                    #{activeGame.number}
                  </span>
                  <span className="font-mono rounded bg-[#F2F0EA] px-2 py-0.5 text-[10.5px] text-[#66645E]">
                    {activeGame.badge}
                  </span>
                </div>
                <h1 className="font-serif mt-1.5 text-[30px] font-medium leading-tight text-[#141413]">
                  {activeGame.title}
                </h1>
                <p className="mt-1 text-[13px] text-[#66645E]">{activeGame.tagline}</p>
              </div>

              <div className="bg-[#FAF9F6] p-5 sm:p-7">{renderGame(activeGame.id)}</div>
            </section>
          </motion.div>
        ) : (
          <motion.div
            key="games-gallery"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-6"
          >
            {/* Hero */}
            <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-white">
              <div className="h-[3px] w-full bg-[#146C43]" />
              <div className="p-5 sm:p-7">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
                      Arcade Editorial · Base 2006–2026
                    </p>
                    <h1 className="font-serif mt-1 text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[#141413] sm:text-[42px]">
                      Minijogos do Brasileirão
                    </h1>
                    <p className="mt-1.5 text-[13.5px] text-[#66645E]">
                      18 desafios interativos gerados diretamente dos nossos dados de tabelas,
                      jogadores, artilharias, troféus e transferências.
                    </p>
                  </div>

                  <SegmentedControl
                    options={CATEGORY_OPTIONS}
                    value={category}
                    onChange={setCategory}
                    layoutId="minigames-cat-pill"
                  />
                </div>
              </div>
            </section>

            {/* 18 Games Clean Independent Cards Grid */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleGames.map((g, idx) => {
                const best = bestScores[g.id];
                return (
                  <motion.button
                    key={g.id}
                    type="button"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(idx * 0.02, 0.24),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setActiveGameId(g.id)}
                    className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#E6E3DB] bg-white p-5 text-left transition-colors hover:border-[#141413]/40 hover:bg-[#FAF9F6]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#8A877F]">
                            {g.number}
                          </span>
                          <span className="font-mono rounded bg-[#F2F0EA] px-2 py-0.5 text-[10px] font-medium text-[#66645E]">
                            {g.badge}
                          </span>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#C7C3B8] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#141413]" />
                      </div>

                      <h2 className="font-serif mt-3 text-[21px] font-medium leading-tight text-[#141413] transition-colors group-hover:text-[#146C43]">
                        {g.title}
                      </h2>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#66645E]">
                        {g.tagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#EFECE5] pt-3">
                      <span className="font-mono text-[11px] text-[#8A877F]">
                        {best !== undefined ? (
                          <>
                            Recorde:{" "}
                            <strong className="text-[#146C43]">
                              {best} {g.scoreUnit}
                            </strong>
                          </>
                        ) : (
                          "Ainda não jogado"
                        )}
                      </span>
                      <span className="text-[12px] font-semibold text-[#146C43]">Jogar</span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

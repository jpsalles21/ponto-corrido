import type { Metadata } from "next";
import { MiniGamesHub } from "@/components/minigames/MiniGamesHub";

export const metadata: Metadata = {
  title: "Minijogos (18 desafios) · Ponto Corrido",
  description:
    "18 minijogos de futebol brasileiro: Tiki-Taka-Toe, Grade Imaculada, Linha do Tempo, Termo do Brasileirão, Duelos de Gols, Transferências e Tabelas.",
};

export default function MinijogosPage() {
  return <MiniGamesHub />;
}

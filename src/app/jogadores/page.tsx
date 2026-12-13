import type { Metadata } from "next";
import { PlayersHub } from "@/components/PlayersHub";

export const metadata: Metadata = {
  title: "Jogadores, Artilharia & Transferências · Ponto Corrido",
  description:
    "Artilheiros, líderes de assistências, histórico de clubes por mês/ano e transferências corrigidas pelo IPCA.",
};

export default function JogadoresPage() {
  return <PlayersHub />;
}

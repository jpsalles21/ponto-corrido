import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlayerProfile } from "@/components/PlayerProfile";
import { PLAYERS, PLAYERS_BY_ID } from "@/lib/players-data";

export function generateStaticParams() {
  return PLAYERS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const player = PLAYERS_BY_ID[id];
  if (!player) return { title: "Jogador · Ponto Corrido" };
  return {
    title: `${player.name} · Jogadores · Ponto Corrido`,
    description: `Carreira, clubes por mês/ano, gols (${player.goals}) e assistências (${player.assists}) de ${player.name} no Brasileirão.`,
  };
}

export default async function JogadorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const player = PLAYERS_BY_ID[id];
  if (!player) notFound();
  return <PlayerProfile player={player} />;
}

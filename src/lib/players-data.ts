import playersRaw from "../../data/players.json";
import topScorersRaw from "../../data/top-scorers.json";
import transfersRaw from "../../data/transfers.json";
import type {
  PlayerPosition,
  PlayerRecord,
  SeasonScorersSerieA,
  SeasonScorerSerieB,
  TransferRecord,
} from "./types";

export const PLAYERS: PlayerRecord[] = (playersRaw as PlayerRecord[]).sort((a, b) =>
  a.name.localeCompare(b.name, "pt-BR")
);

export const PLAYERS_BY_ID: Record<string, PlayerRecord> = Object.fromEntries(
  PLAYERS.map((p) => [p.id, p])
);

export const TOP_SCORERS_SERIE_A: SeasonScorersSerieA[] =
  topScorersRaw.serieA as SeasonScorersSerieA[];

export const TOP_SCORERS_SERIE_B: SeasonScorerSerieB[] =
  topScorersRaw.serieB as SeasonScorerSerieB[];

export const TRANSFERS: TransferRecord[] = transfersRaw as TransferRecord[];

const MONTH_PT = [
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

export function formatMonthYear(ym: string | null): string {
  if (!ym) return "Atual";
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return `${MONTH_PT[m - 1] ?? m}/${y}`;
}

export function ymToMonths(ym: string | null): number {
  if (!ym) return 2026 * 12 + 12;
  const [y, m] = ym.split("-").map(Number);
  return (y || 2026) * 12 + (m || 1);
}

export interface TeammateOverlap {
  clubId?: string;
  clubName: string;
  from: string;
  to: string | null;
}

/**
 * Checks if two players played for the same club during an overlapping YYYY-MM window.
 */
export function findTeammateOverlap(
  p1: PlayerRecord,
  p2: PlayerRecord
): TeammateOverlap | null {
  if (p1.id === p2.id) return null;
  for (const s1 of p1.stints) {
    for (const s2 of p2.stints) {
      const sameClub =
        (s1.clubId && s2.clubId && s1.clubId === s2.clubId) ||
        s1.clubName.toLowerCase() === s2.clubName.toLowerCase();
      if (!sameClub) continue;

      const start1 = ymToMonths(s1.from);
      const end1 = ymToMonths(s1.to);
      const start2 = ymToMonths(s2.from);
      const end2 = ymToMonths(s2.to);

      const overlapStart = Math.max(start1, start2);
      const overlapEnd = Math.min(end1, end2);
      if (overlapStart <= overlapEnd) {
        const fromStr = start1 >= start2 ? s1.from : s2.from;
        const toStr = end1 <= end2 ? s1.to : s2.to;
        return {
          clubId: s1.clubId ?? s2.clubId,
          clubName: s1.clubName,
          from: fromStr,
          to: toStr,
        };
      }
    }
  }
  return null;
}

export function playerPlayedForClub(player: PlayerRecord, clubId: string): boolean {
  return player.stints.some((s) => s.clubId === clubId);
}

export function getPlayersByClub(clubId: string): PlayerRecord[] {
  return PLAYERS.filter((p) => playerPlayedForClub(p, clubId));
}

export function getPlayersInBothClubs(clubA: string, clubB: string): PlayerRecord[] {
  return PLAYERS.filter(
    (p) => playerPlayedForClub(p, clubA) && playerPlayedForClub(p, clubB)
  );
}

export function getPlayerTransfers(playerId: string): TransferRecord[] {
  return TRANSFERS.filter((t) => t.playerId === playerId).sort((a, b) => b.year - a.year);
}

export function computePlayerHubAnalytics() {
  const byGoals = [...PLAYERS].sort((a, b) => b.goals - a.goals || a.matches - b.matches);
  const byAssists = [...PLAYERS].sort((a, b) => b.assists - a.assists || b.goals - a.goals);
  const byGA = [...PLAYERS].sort(
    (a, b) => b.goals + b.assists - (a.goals + a.assists) || b.goals - a.goals
  );
  const byMatches = [...PLAYERS].sort((a, b) => b.matches - a.matches);
  const byGoalsPerMatch = [...PLAYERS]
    .filter((p) => p.matches >= 50)
    .sort((a, b) => b.goals / b.matches - a.goals / a.matches);
  const byClubsCount = [...PLAYERS].sort((a, b) => {
    const uniqA = new Set(a.stints.filter((s) => s.clubId).map((s) => s.clubId)).size;
    const uniqB = new Set(b.stints.filter((s) => s.clubId).map((s) => s.clubId)).size;
    return uniqB - uniqA || b.matches - a.matches;
  });

  // Top scorer single-season extremes (Série A)
  const flatScorers = TOP_SCORERS_SERIE_A.flatMap((row) =>
    row.scorers.map((sc) => ({ ...sc, year: row.year }))
  );
  const highestGoldenBoots = [...flatScorers]
    .sort((a, b) => b.goals - a.goals || b.year - a.year)
    .slice(0, 10);
  const lowestGoldenBoots = [...flatScorers]
    .sort((a, b) => a.goals - b.goals || b.year - a.year)
    .slice(0, 10);

  // Assist leaders single-season extremes
  const highestAssistSeasons = [...TOP_SCORERS_SERIE_A]
    .map((r) => ({ ...r.assistLeader, year: r.year }))
    .sort((a, b) => b.assists - a.assists || b.year - a.year)
    .slice(0, 10);

  // Multiple golden boot winners
  const scorerCountMap = new Map<string, { name: string; playerId: string; years: number[]; totalGoals: number }>();
  for (const sc of flatScorers) {
    if (!scorerCountMap.has(sc.playerId)) {
      scorerCountMap.set(sc.playerId, {
        name: sc.name,
        playerId: sc.playerId,
        years: [],
        totalGoals: 0,
      });
    }
    const entry = scorerCountMap.get(sc.playerId)!;
    entry.years.push(sc.year);
    entry.totalGoals += sc.goals;
  }
  const multipleGoldenBoots = Array.from(scorerCountMap.values())
    .filter((x) => x.years.length >= 2)
    .sort((a, b) => b.years.length - a.years.length || b.totalGoals - a.totalGoals);

  // Clubs with most golden boot winners (Série A)
  const clubScorersMap = new Map<string, { teamId: string; count: number; years: number[] }>();
  for (const sc of flatScorers) {
    if (!clubScorersMap.has(sc.teamId)) {
      clubScorersMap.set(sc.teamId, { teamId: sc.teamId, count: 0, years: [] });
    }
    const entry = clubScorersMap.get(sc.teamId)!;
    entry.count += 1;
    entry.years.push(sc.year);
  }
  const clubsMostGoldenBoots = Array.from(clubScorersMap.values()).sort(
    (a, b) => b.count - a.count || b.years[b.years.length - 1] - a.years[a.years.length - 1]
  );

  // Goals by position
  const posMap = new Map<PlayerPosition, { position: PlayerPosition; players: number; goals: number; assists: number }>();
  for (const p of PLAYERS) {
    if (!posMap.has(p.position)) {
      posMap.set(p.position, { position: p.position, players: 0, goals: 0, assists: 0 });
    }
    const entry = posMap.get(p.position)!;
    entry.players += 1;
    entry.goals += p.goals;
    entry.assists += p.assists;
  }
  const byPosition = Array.from(posMap.values()).sort((a, b) => b.goals - a.goals);

  // Série B top scorer extremes
  const highestSerieBScorers = [...TOP_SCORERS_SERIE_B]
    .sort((a, b) => b.goals - a.goals || b.year - a.year)
    .slice(0, 8);
  const lowestSerieBScorers = [...TOP_SCORERS_SERIE_B]
    .sort((a, b) => a.goals - b.goals || b.year - a.year)
    .slice(0, 8);

  return {
    byGoals,
    byAssists,
    byGA,
    byMatches,
    byGoalsPerMatch,
    byClubsCount,
    highestGoldenBoots,
    lowestGoldenBoots,
    highestAssistSeasons,
    multipleGoldenBoots,
    clubsMostGoldenBoots,
    byPosition,
    highestSerieBScorers,
    lowestSerieBScorers,
  };
}

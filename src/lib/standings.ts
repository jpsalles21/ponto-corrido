import { getExternalQualifiers, TEAMS_BY_ID } from "./data-loader";
import type {
  AllTimeRankingRow,
  BiggestMatchRecord,
  ClinchInfo,
  ClubAnalytics,
  ClubRoundExtreme,
  ClubRoundSeasonSnapshot,
  ClubSeasonSummary,
  CompetitionAnalytics,
  CompetitionSeasonRow,
  ExternalQualifier,
  FormResult,
  HeadToHeadMatch,
  HeadToHeadStats,
  Match,
  SeasonData,
  SeasonClubRecord,
  SeasonDetailAnalytics,
  StandingRow,
  StateRankingRow,
  TableFilterMode,
  ZoneType,
} from "./types";

interface TeamAccumulator {
  teamId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  yellowCards: number;
  redCards: number;
  form: FormResult[];
  pointAdjustment: number;
  adjustmentReason?: string;
}

function getZone(position: number, season: SeasonData, round: number, mode: TableFilterMode): ZoneType {
  if (mode !== "cumulative") return "neutral";
  const regRounds = season.regularRounds ?? season.totalRounds;
  if (position === 1 && round >= regRounds) return "champion";
  const { promotion, playoffs, libertadores, preLibertadores, sulAmericana, rebaixamento } =
    season.zones;
  if (promotion && position >= promotion[0] && position <= promotion[1]) return "promotion";
  if (playoffs && position >= playoffs[0] && position <= playoffs[1]) return "playoffs";
  if (libertadores && position >= libertadores[0] && position <= libertadores[1]) {
    return "libertadores";
  }
  if (preLibertadores && position >= preLibertadores[0] && position <= preLibertadores[1]) {
    return "pre-libertadores";
  }
  if (sulAmericana && position >= sulAmericana[0] && position <= sulAmericana[1]) {
    return "sul-americana";
  }
  if (position >= rebaixamento[0] && position <= rebaixamento[1]) return "rebaixamento";
  return "neutral";
}

function applyMatch(
  acc: Record<string, TeamAccumulator>,
  m: Match,
  venueFilter: "all" | "home" | "away"
) {
  const home = acc[m.home];
  const away = acc[m.away];
  if (!home || !away) return;

  if (m.doubleWO) {
    if (venueFilter === "all" || venueFilter === "home") {
      home.played += 1;
      home.losses += 1;
      home.goalsAgainst += 3;
      home.form.push("L");
    }
    if (venueFilter === "all" || venueFilter === "away") {
      away.played += 1;
      away.losses += 1;
      away.goalsAgainst += 3;
      away.form.push("L");
    }
    return;
  }

  const hg = m.homeGoals;
  const ag = m.awayGoals;

  if (venueFilter === "all" || venueFilter === "home") {
    home.played += 1;
    home.goalsFor += hg;
    home.goalsAgainst += ag;
    home.yellowCards += m.homeYellow ?? 0;
    home.redCards += m.homeRed ?? 0;
    if (hg > ag) {
      home.wins += 1;
      home.points += 3;
      home.form.push("W");
    } else if (hg < ag) {
      home.losses += 1;
      home.form.push("L");
    } else {
      home.draws += 1;
      home.points += 1;
      home.form.push("D");
    }
  }

  if (venueFilter === "all" || venueFilter === "away") {
    away.played += 1;
    away.goalsFor += ag;
    away.goalsAgainst += hg;
    away.yellowCards += m.awayYellow ?? 0;
    away.redCards += m.awayRed ?? 0;
    if (ag > hg) {
      away.wins += 1;
      away.points += 3;
      away.form.push("W");
    } else if (ag < hg) {
      away.losses += 1;
      away.form.push("L");
    } else {
      away.draws += 1;
      away.points += 1;
      away.form.push("D");
    }
  }
}

function compareHeadToHeadPair(
  aId: string,
  bId: string,
  playedMatches: Match[]
): number {
  let ptsA = 0;
  let ptsB = 0;
  let gfA = 0;
  let gfB = 0;
  for (const m of playedMatches) {
    if (m.doubleWO) continue;
    if (m.home === aId && m.away === bId) {
      gfA += m.homeGoals;
      gfB += m.awayGoals;
      if (m.homeGoals > m.awayGoals) ptsA += 3;
      else if (m.homeGoals < m.awayGoals) ptsB += 3;
      else {
        ptsA += 1;
        ptsB += 1;
      }
    } else if (m.home === bId && m.away === aId) {
      gfB += m.homeGoals;
      gfA += m.awayGoals;
      if (m.homeGoals > m.awayGoals) ptsB += 3;
      else if (m.homeGoals < m.awayGoals) ptsA += 3;
      else {
        ptsA += 1;
        ptsB += 1;
      }
    }
  }
  if (ptsB !== ptsA) return ptsB - ptsA;
  const gdA = gfA - gfB;
  const gdB = gfB - gfA;
  if (gdB !== gdA) return gdB - gdA;
  if (gfB !== gfA) return gfB - gfA;
  return 0;
}

function sortAccumulators(
  list: TeamAccumulator[],
  playedMatches: Match[]
): TeamAccumulator[] {
  // Count how many teams share each (points, wins, goalDiff, goalsFor) tuple
  // CBF rule: Head-to-head only applies when exactly 2 clubs are tied
  const tieCounts = new Map<string, number>();
  for (const x of list) {
    const k = `${x.points}|${x.wins}|${x.goalsFor - x.goalsAgainst}|${x.goalsFor}`;
    tieCounts.set(k, (tieCounts.get(k) ?? 0) + 1);
  }

  return [...list].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;

    // 5. Head-to-head (only when exactly 2 teams are tied on P, V, SG, GP)
    const tieKey = `${a.points}|${a.wins}|${gdA}|${a.goalsFor}`;
    if (tieCounts.get(tieKey) === 2) {
      const h2h = compareHeadToHeadPair(a.teamId, b.teamId, playedMatches);
      if (h2h !== 0) return h2h;
    }

    // 6. Fewest red cards received
    if (a.redCards !== b.redCards) return a.redCards - b.redCards;

    // 7. Fewest yellow cards received
    if (a.yellowCards !== b.yellowCards) return a.yellowCards - b.yellowCards;

    // 8. Alphabetical fallback
    const nameA = TEAMS_BY_ID[a.teamId]?.name ?? a.teamId;
    const nameB = TEAMS_BY_ID[b.teamId]?.name ?? b.teamId;
    return nameA.localeCompare(nameB, "pt-BR");
  });
}

function buildRawTable(
  season: SeasonData,
  upToRound: number,
  mode: TableFilterMode
): TeamAccumulator[] {
  const acc: Record<string, TeamAccumulator> = {};
  for (const teamId of season.teams) {
    acc[teamId] = {
      teamId,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      yellowCards: 0,
      redCards: 0,
      form: [],
      pointAdjustment: 0,
    };
  }

  const regularCap = season.regularRounds ?? season.totalRounds;
  let startRound = 1;
  let endRound = Math.min(upToRound, regularCap);
  let venueFilter: "all" | "home" | "away" = "all";

  if (mode === "first_half") {
    startRound = 1;
    endRound = Math.min(upToRound, 19);
  } else if (mode === "second_half") {
    startRound = 20;
    endRound = Math.min(upToRound, regularCap);
  } else if (mode === "home") {
    venueFilter = "home";
  } else if (mode === "away") {
    venueFilter = "away";
  }

  const playedMatches: Match[] = [];
  for (const r of season.rounds) {
    if (r.round < startRound || r.round > endRound) continue;
    for (const m of r.matches) {
      applyMatch(acc, m, venueFilter);
      if (venueFilter === "all") playedMatches.push(m);
    }
  }

  // Apply official STJD point adjustments on cumulative full-table view
  if (mode === "cumulative" && season.pointAdjustments?.length) {
    for (const adj of season.pointAdjustments) {
      if (upToRound >= adj.round && acc[adj.teamId]) {
        acc[adj.teamId].points += adj.points;
        acc[adj.teamId].pointAdjustment += adj.points;
        acc[adj.teamId].adjustmentReason = adj.reason;
      }
    }
  }

  return sortAccumulators(Object.values(acc), playedMatches);
}

function isMathematicallyAhead(
  a: TeamAccumulator,
  b: TeamAccumulator,
  totalRounds: number
): boolean {
  const remB = Math.max(0, totalRounds - b.played);
  const maxPtsB = b.points + 3 * remB;
  const maxWinsB = b.wins + remB;
  if (a.points > maxPtsB) return true;
  if (a.points === maxPtsB && a.wins > maxWinsB) return true;
  return false;
}

interface TeamClinchMilestones {
  championRound?: number;
  promotedRound?: number;
  relegatedRound?: number;
}

const seasonClinchCache = new WeakMap<SeasonData, Record<string, TeamClinchMilestones>>();

export function getSeasonClinchMilestones(
  season: SeasonData
): Record<string, TeamClinchMilestones> {
  const cached = seasonClinchCache.get(season);
  if (cached) return cached;

  const milestones: Record<string, TeamClinchMilestones> = {};
  for (const tid of season.teams) {
    milestones[tid] = {};
  }

  const isSerieB = season.competitionId === "serie-b";
  const totalRounds = season.totalRounds;
  const regularRounds = season.regularRounds ?? totalRounds;
  const hasPlayoffs = Boolean(season.zones.playoffs);
  const directPromoSlots = hasPlayoffs ? (season.zones.promotion?.[1] ?? 2) : 4;

  // Build regular-season final table so regular-season champion/relegated are evaluated properly
  const finalRegRaw = buildRawTable(season, regularRounds, "cumulative");
  const finalPosByTeam: Record<string, number> = {};
  finalRegRaw.forEach((row, idx) => {
    finalPosByTeam[row.teamId] = idx + 1;
  });

  for (let r = 1; r <= regularRounds; r++) {
    const table = buildRawTable(season, r, "cumulative");

    // 1. Champion check (only for the actual final champion)
    const leader = table[0];
    if (leader && finalPosByTeam[leader.teamId] === 1 && !milestones[leader.teamId].championRound) {
      if (r === regularRounds) {
        milestones[leader.teamId].championRound = r;
      } else {
        const allBehind = table
          .slice(1)
          .every((other) => isMathematicallyAhead(leader, other, regularRounds));
        if (allBehind) {
          milestones[leader.teamId].championRound = r;
        }
      }
    }

    // 2. Direct promotion check (Serie B top 4 before 2026; top 2 from 2026 onwards)
    if (isSerieB) {
      for (let i = 0; i < Math.min(directPromoSlots, table.length); i++) {
        const row = table[i];
        if (finalPosByTeam[row.teamId] > directPromoSlots) continue;
        if (milestones[row.teamId].promotedRound) continue;
        if (r === regularRounds) {
          milestones[row.teamId].promotedRound = r;
        } else {
          let canPassCount = 0;
          for (const other of table) {
            if (other.teamId === row.teamId) continue;
            if (!isMathematicallyAhead(row, other, regularRounds)) {
              canPassCount += 1;
            }
          }
          if (canPassCount <= directPromoSlots - 1) {
            milestones[row.teamId].promotedRound = r;
          }
        }
      }
    }

    // 3. Relegation check (bottom 4 teams: 17th-20th)
    for (let i = Math.max(0, table.length - 4); i < table.length; i++) {
      const row = table[i];
      if (finalPosByTeam[row.teamId] < 17) continue;
      if (milestones[row.teamId].relegatedRound) continue;
      if (r === regularRounds) {
        milestones[row.teamId].relegatedRound = r;
      } else {
        let unreachableCount = 0;
        for (const other of table) {
          if (other.teamId === row.teamId) continue;
          if (isMathematicallyAhead(other, row, regularRounds)) {
            unreachableCount += 1;
          }
        }
        if (unreachableCount >= 16) {
          milestones[row.teamId].relegatedRound = r;
        }
      }
    }
  }

  // Playoff winners earn promotion at the final playoff round (R40)
  if (isSerieB && season.playoffPromoted?.length) {
    for (const tid of season.playoffPromoted) {
      if (milestones[tid] && !milestones[tid].promotedRound) {
        milestones[tid].promotedRound = totalRounds;
      }
    }
  }

  seasonClinchCache.set(season, milestones);
  return milestones;
}

function buildClinchInfo(
  teamId: string,
  round: number,
  season: SeasonData,
  milestones: Record<string, TeamClinchMilestones>
): ClinchInfo | undefined {
  const m = milestones[teamId];
  if (!m) return undefined;
  const regular = season.regularRounds ?? season.totalRounds;

  if (m.championRound && round >= m.championRound) {
    const ahead = regular - m.championRound;
    return {
      type: "champion",
      round: m.championRound,
      note:
        ahead > 0
          ? `Matematicamente campeão na ${m.championRound}ª rodada (${ahead} ${
              ahead === 1 ? "rodada" : "rodadas"
            } de antecedência)`
          : `Campeão confirmado na ${m.championRound}ª rodada`,
    };
  }

  if (m.promotedRound && round >= m.promotedRound) {
    if (season.playoffPromoted?.includes(teamId) && m.promotedRound > regular) {
      return {
        type: "promoted",
        round: m.promotedRound,
        note: "Acesso garantido nos playoffs da Série B",
      };
    }
    const ahead = regular - m.promotedRound;
    return {
      type: "promoted",
      round: m.promotedRound,
      note:
        ahead > 0
          ? `Acesso matematicamente garantido na ${m.promotedRound}ª rodada (${ahead} ${
              ahead === 1 ? "rodada" : "rodadas"
            } de antecedência)`
          : `Acesso confirmado na ${m.promotedRound}ª rodada`,
    };
  }

  if (m.relegatedRound && round >= m.relegatedRound) {
    const ahead = regular - m.relegatedRound;
    return {
      type: "relegated",
      round: m.relegatedRound,
      note:
        ahead > 0
          ? `Matematicamente rebaixado na ${m.relegatedRound}ª rodada (${ahead} ${
              ahead === 1 ? "rodada" : "rodadas"
            } de antecedência)`
          : `Rebaixado na ${m.relegatedRound}ª rodada`,
    };
  }

  return undefined;
}

export function computeStandings(
  season: SeasonData,
  upToRound: number,
  mode: TableFilterMode = "cumulative"
): StandingRow[] {
  const clampedRound = Math.max(1, Math.min(season.totalRounds, upToRound));
  const current = buildRawTable(season, clampedRound, mode);
  const milestones = mode === "cumulative" ? getSeasonClinchMilestones(season) : null;

  const prevPositions: Record<string, number> = {};
  if (clampedRound > 1) {
    const canComparePrev = !(mode === "second_half" && clampedRound <= 20);
    if (canComparePrev) {
      const prev = buildRawTable(season, clampedRound - 1, mode);
      prev.forEach((row, idx) => {
        prevPositions[row.teamId] = idx + 1;
      });
    }
  }

  const activeExternals =
    mode === "cumulative" && season.competitionId === "serie-a"
      ? getExternalQualifiers(season.year, season.competitionId).filter(
          (q) => q.fromRound <= clampedRound
        )
      : [];
  const externalByTeam = new Map<string, ExternalQualifier>();
  for (const ext of activeExternals) {
    externalByTeam.set(ext.teamId, ext);
  }

  // Dynamic slot allocation for Serie A (G4 -> G5/G6, G6 -> G7/G8/G9 + Sula shift)
  const isSerieA = season.competitionId === "serie-a";
  const baseDirect = isSerieA ? 4 : 0;
  const basePre = isSerieA && season.year >= 2016 ? 2 : 0;
  const baseSula = isSerieA ? (season.year >= 2016 ? 6 : 8) : 0;
  let directLeft = baseDirect;
  let preLeft = basePre;
  let sulaLeft = baseSula;

  return current.map((row, idx) => {
    const position = idx + 1;
    const previousPosition = prevPositions[row.teamId] ?? null;
    const positionDelta = previousPosition !== null ? previousPosition - position : 0;
    const maxPts = row.played * 3;
    const efficiency = maxPts > 0 ? (row.points / maxPts) * 100 : 0;
    const ext = externalByTeam.get(row.teamId);

    let zone: ZoneType = getZone(position, season, clampedRound, mode);
    let qualifiedViaLeague: StandingRow["qualifiedViaLeague"] = undefined;

    if (mode === "cumulative") {
      if (isSerieA) {
        if (position >= 17) {
          zone = "rebaixamento";
        } else if (ext) {
          zone =
            position === 1 && clampedRound === season.totalRounds
              ? "champion"
              : ext.stage;
          // If the club also finished within the base Libertadores cutoff, it still counts as via-league
          if (position <= baseDirect + basePre) {
            qualifiedViaLeague = position <= baseDirect ? "libertadores" : "pre-libertadores";
          }
        } else if (directLeft > 0) {
          zone =
            position === 1 && clampedRound === season.totalRounds
              ? "champion"
              : "libertadores";
          directLeft -= 1;
          qualifiedViaLeague = "libertadores";
        } else if (preLeft > 0) {
          zone = "pre-libertadores";
          preLeft -= 1;
          qualifiedViaLeague = "pre-libertadores";
        } else if (sulaLeft > 0) {
          zone = "sul-americana";
          sulaLeft -= 1;
          qualifiedViaLeague = "sul-americana";
        } else {
          zone = "neutral";
        }
      } else {
        // Serie B
        const directMax = season.zones.promotion?.[1] ?? 4;
        if (position <= directMax) {
          qualifiedViaLeague = "promotion";
        } else if (
          clampedRound === season.totalRounds &&
          season.playoffPromoted?.includes(row.teamId)
        ) {
          qualifiedViaLeague = "promotion";
          zone = "promotion";
        }
      }
    }

    return {
      position,
      previousPosition,
      positionDelta,
      teamId: row.teamId,
      played: row.played,
      wins: row.wins,
      draws: row.draws,
      losses: row.losses,
      goalsFor: row.goalsFor,
      goalsAgainst: row.goalsAgainst,
      goalDiff: row.goalsFor - row.goalsAgainst,
      points: row.points,
      yellowCards: row.yellowCards,
      redCards: row.redCards,
      efficiency,
      form: row.form.slice(-5),
      pointAdjustment: row.pointAdjustment,
      adjustmentReason: row.adjustmentReason,
      zone,
      clinch: milestones ? buildClinchInfo(row.teamId, clampedRound, season, milestones) : undefined,
      externalQualifier: ext,
      qualifiedViaLeague,
    };
  });
}

// Memoized cache for full-season cumulative snapshots (1..38) to keep cross-season queries instant
const seasonSnapshotCache = new WeakMap<SeasonData, StandingRow[][]>();

export function getAllRoundStandings(season: SeasonData): StandingRow[][] {
  const cached = seasonSnapshotCache.get(season);
  if (cached) return cached;

  const all: StandingRow[][] = [];
  for (let r = 1; r <= season.totalRounds; r++) {
    all.push(computeStandings(season, r, "cumulative"));
  }
  seasonSnapshotCache.set(season, all);
  return all;
}

export interface ClubAnalyticsOptions {
  fromYear?: number;
  toYear?: number;
  venue?: "all" | "home" | "away";
  half?: "all" | "first" | "second";
}

export function computeClubAnalytics(
  teamId: string,
  allSeasons: SeasonData[],
  options: ClubAnalyticsOptions = {}
): ClubAnalytics {
  const { fromYear, toYear, venue = "all", half = "all" } = options;

  const filteredSeasons = allSeasons.filter((s) => {
    if (fromYear && s.year < fromYear) return false;
    if (toYear && s.year > toYear) return false;
    return true;
  });

  const participatedSeasons = filteredSeasons.filter((s) => s.teams.includes(teamId));
  const missedYears = filteredSeasons
    .filter((s) => !s.teams.includes(teamId))
    .map((s) => s.year);

  const seasonSummaries: ClubSeasonSummary[] = [];
  const roundBuckets: ClubRoundSeasonSnapshot[][] = Array.from({ length: 38 }, () => []);

  let totalMatches = 0;
  let totalWins = 0;
  let totalDraws = 0;
  let totalLosses = 0;
  let totalPoints = 0;
  let totalGF = 0;
  let totalGA = 0;
  let totalYellow = 0;
  let totalRed = 0;
  let matchesWithCardData = 0;
  let cleanSheets = 0;
  let failedToScore = 0;
  let longestWinStreak = 0;
  let longestUnbeatenStreak = 0;

  const titles: number[] = [];
  const runnerUps: number[] = [];
  let g4Count = 0;
  let g6Count = 0;
  let z4Count = 0;
  const libertadoresViaLeagueYears: number[] = [];
  const sulAmericanaViaLeagueYears: number[] = [];
  const promotionYears: number[] = [];
  const relegationYears: number[] = [];

  for (const season of participatedSeasons) {
    const allRounds = getAllRoundStandings(season);
    const roundPositions: number[] = [];
    const roundPoints: number[] = [];

    for (let r = 0; r < season.totalRounds; r++) {
      const row = allRounds[r].find((x) => x.teamId === teamId);
      if (row) {
        roundPositions.push(row.position);
        roundPoints.push(row.points);
        if (r < 38) {
          roundBuckets[r].push({
            year: season.year,
            position: row.position,
            points: row.points,
            wins: row.wins,
            draws: row.draws,
            losses: row.losses,
            goalsFor: row.goalsFor,
            goalsAgainst: row.goalsAgainst,
            goalDiff: row.goalDiff,
          });
        }
      }
    }

    const finalFullRow = allRounds[season.totalRounds - 1].find((x) => x.teamId === teamId)!;
    const finalPos = finalFullRow.position;
    if (finalPos === 1) titles.push(season.year);
    if (finalPos === 2) runnerUps.push(season.year);
    if (finalPos <= 4) g4Count += 1;
    if (finalPos <= 6) g6Count += 1;
    if (finalPos >= 17) {
      z4Count += 1;
      relegationYears.push(season.year);
    }
    if (
      finalFullRow.qualifiedViaLeague === "libertadores" ||
      finalFullRow.qualifiedViaLeague === "pre-libertadores"
    ) {
      libertadoresViaLeagueYears.push(season.year);
    } else if (finalFullRow.qualifiedViaLeague === "sul-americana") {
      sulAmericanaViaLeagueYears.push(season.year);
    } else if (finalFullRow.qualifiedViaLeague === "promotion") {
      promotionYears.push(season.year);
    }

    // For filtered KPI stats (venue / half), compute from matches directly
    let sMatches = 0;
    let sWins = 0;
    let sDraws = 0;
    let sLosses = 0;
    let sPoints = 0;
    let sGF = 0;
    let sGA = 0;
    let curWinStreak = 0;
    let curUnbeatenStreak = 0;

    for (const r of season.rounds) {
      if (half === "first" && r.round > 19) continue;
      if (half === "second" && r.round <= 19) continue;
      for (const m of r.matches) {
        const isHome = m.home === teamId;
        const isAway = m.away === teamId;
        if (!isHome && !isAway) continue;
        if (venue === "home" && !isHome) continue;
        if (venue === "away" && !isAway) continue;

        sMatches += 1;
        if (m.doubleWO) {
          sLosses += 1;
          sGA += 3;
          curWinStreak = 0;
          curUnbeatenStreak = 0;
          continue;
        }
        const gf = isHome ? m.homeGoals : m.awayGoals;
        const ga = isHome ? m.awayGoals : m.homeGoals;
        sGF += gf;
        sGA += ga;
        if (ga === 0) cleanSheets += 1;
        if (gf === 0) failedToScore += 1;
        if (m.homeYellow !== undefined || m.homeRed !== undefined) {
          matchesWithCardData += 1;
          totalYellow += isHome ? (m.homeYellow ?? 0) : (m.awayYellow ?? 0);
          totalRed += isHome ? (m.homeRed ?? 0) : (m.awayRed ?? 0);
        }
        if (gf > ga) {
          sWins += 1;
          sPoints += 3;
          curWinStreak += 1;
          curUnbeatenStreak += 1;
          if (curWinStreak > longestWinStreak) longestWinStreak = curWinStreak;
          if (curUnbeatenStreak > longestUnbeatenStreak) longestUnbeatenStreak = curUnbeatenStreak;
        } else if (gf < ga) {
          sLosses += 1;
          curWinStreak = 0;
          curUnbeatenStreak = 0;
        } else {
          sDraws += 1;
          sPoints += 1;
          curWinStreak = 0;
          curUnbeatenStreak += 1;
          if (curUnbeatenStreak > longestUnbeatenStreak) longestUnbeatenStreak = curUnbeatenStreak;
        }
      }
    }

    // Apply STJD adjustments only when unfiltered by venue/half
    if (venue === "all" && half === "all" && season.pointAdjustments?.length) {
      for (const adj of season.pointAdjustments) {
        if (adj.teamId === teamId) sPoints += adj.points;
      }
    }

    totalMatches += sMatches;
    totalWins += sWins;
    totalDraws += sDraws;
    totalLosses += sLosses;
    totalPoints += sPoints;
    totalGF += sGF;
    totalGA += sGA;

    const sEff = sMatches > 0 ? (sPoints / (sMatches * 3)) * 100 : 0;
    seasonSummaries.push({
      year: season.year,
      position: finalPos,
      played: sMatches,
      points: sPoints,
      wins: sWins,
      draws: sDraws,
      losses: sLosses,
      goalsFor: sGF,
      goalsAgainst: sGA,
      goalDiff: sGF - sGA,
      efficiency: sEff,
      roundPositions,
      roundPoints,
    });
  }

  const n = participatedSeasons.length;

  let bestFinish: { position: number; years: number[] } | null = null;
  let worstFinish: { position: number; years: number[] } | null = null;
  if (n > 0) {
    const minPos = Math.min(...seasonSummaries.map((s) => s.position));
    const maxPos = Math.max(...seasonSummaries.map((s) => s.position));
    bestFinish = {
      position: minPos,
      years: seasonSummaries.filter((s) => s.position === minPos).map((s) => s.year),
    };
    worstFinish = {
      position: maxPos,
      years: seasonSummaries.filter((s) => s.position === maxPos).map((s) => s.year),
    };
  }

  const roundExtremes: ClubRoundExtreme[] = roundBuckets.map((snapshots, idx) => {
    const round = idx + 1;
    if (snapshots.length === 0) {
      return {
        round,
        bestPosition: 0,
        bestYears: [],
        worstPosition: 0,
        worstYears: [],
        avgPosition: 0,
        avgPoints: 0,
        bestPoints: 0,
        bestPointsYears: [],
        worstPoints: 0,
        worstPointsYears: [],
        snapshots: [],
      };
    }

    const bestPos = Math.min(...snapshots.map((s) => s.position));
    const worstPos = Math.max(...snapshots.map((s) => s.position));
    const avgPos = snapshots.reduce((sum, s) => sum + s.position, 0) / snapshots.length;
    const avgPts = snapshots.reduce((sum, s) => sum + s.points, 0) / snapshots.length;
    const bestPts = Math.max(...snapshots.map((s) => s.points));
    const worstPts = Math.min(...snapshots.map((s) => s.points));

    return {
      round,
      bestPosition: bestPos,
      bestYears: snapshots.filter((s) => s.position === bestPos).map((s) => s.year),
      worstPosition: worstPos,
      worstYears: snapshots.filter((s) => s.position === worstPos).map((s) => s.year),
      avgPosition: avgPos,
      avgPoints: avgPts,
      bestPoints: bestPts,
      bestPointsYears: snapshots.filter((s) => s.points === bestPts).map((s) => s.year),
      worstPoints: worstPts,
      worstPointsYears: snapshots.filter((s) => s.points === worstPts).map((s) => s.year),
      snapshots,
    };
  });

  return {
    teamId,
    seasonsPlayed: n,
    participatedYears: participatedSeasons.map((s) => s.year),
    missedYears,
    matches: totalMatches,
    wins: totalWins,
    draws: totalDraws,
    losses: totalLosses,
    points: totalPoints,
    goalsFor: totalGF,
    goalsAgainst: totalGA,
    goalDiff: totalGF - totalGA,
    efficiency: totalMatches > 0 ? (totalPoints / (totalMatches * 3)) * 100 : 0,
    avgPointsPerSeason: n > 0 ? totalPoints / n : 0,
    avgGoalsForPerSeason: n > 0 ? totalGF / n : 0,
    avgGoalsAgainstPerSeason: n > 0 ? totalGA / n : 0,
    avgGoalsForPerMatch: totalMatches > 0 ? totalGF / totalMatches : 0,
    avgGoalsAgainstPerMatch: totalMatches > 0 ? totalGA / totalMatches : 0,
    avgPosition:
      n > 0 ? seasonSummaries.reduce((sum, s) => sum + s.position, 0) / n : 0,
    titles,
    runnerUps,
    g4Count,
    g6Count,
    z4Count,
    yellowCards: totalYellow,
    redCards: totalRed,
    matchesWithCardData,
    avgYellowPerMatch: matchesWithCardData > 0 ? totalYellow / matchesWithCardData : 0,
    avgRedPerMatch: matchesWithCardData > 0 ? totalRed / matchesWithCardData : 0,
    cleanSheets,
    failedToScore,
    longestWinStreak,
    longestUnbeatenStreak,
    libertadoresViaLeagueYears,
    sulAmericanaViaLeagueYears,
    promotionYears,
    relegationYears,
    bestFinish,
    worstFinish,
    seasonSummaries,
    roundExtremes,
  };
}

export function computeHeadToHead(
  teamId: string,
  opponentId: string,
  seasons: SeasonData[]
): HeadToHeadStats {
  const matches: HeadToHeadMatch[] = [];
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;
  let homeWins = 0;
  let homeDraws = 0;
  let homeLosses = 0;
  let awayWins = 0;
  let awayDraws = 0;
  let awayLosses = 0;

  for (const season of seasons) {
    if (!season.teams.includes(teamId) || !season.teams.includes(opponentId)) continue;
    for (const r of season.rounds) {
      for (const m of r.matches) {
        const isHome = m.home === teamId && m.away === opponentId;
        const isAway = m.away === teamId && m.home === opponentId;
        if (!isHome && !isAway) continue;
        if (m.doubleWO) continue;

        const tg = isHome ? m.homeGoals : m.awayGoals;
        const og = isHome ? m.awayGoals : m.homeGoals;
        goalsFor += tg;
        goalsAgainst += og;

        let result: FormResult = "D";
        if (tg > og) {
          result = "W";
          wins += 1;
          if (isHome) homeWins += 1;
          else awayWins += 1;
        } else if (tg < og) {
          result = "L";
          losses += 1;
          if (isHome) homeLosses += 1;
          else awayLosses += 1;
        } else {
          draws += 1;
          if (isHome) homeDraws += 1;
          else awayDraws += 1;
        }

        matches.push({
          year: season.year,
          round: r.round,
          date: m.date,
          isHome,
          teamGoals: tg,
          opponentGoals: og,
          result,
        });
      }
    }
  }

  const played = matches.length;
  const pts = wins * 3 + draws;

  return {
    teamId,
    opponentId,
    played,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    goalDiff: goalsFor - goalsAgainst,
    efficiency: played > 0 ? (pts / (played * 3)) * 100 : 0,
    homeWins,
    homeDraws,
    homeLosses,
    awayWins,
    awayDraws,
    awayLosses,
    matches: matches.reverse(), // most recent first
  };
}

export interface ClubTopOpponent {
  opponentId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
}

export function computeTopOpponents(
  teamId: string,
  seasons: SeasonData[],
  limit = 6
): ClubTopOpponent[] {
  const map = new Map<string, ClubTopOpponent>();
  for (const season of seasons) {
    if (!season.teams.includes(teamId)) continue;
    for (const r of season.rounds) {
      for (const m of r.matches) {
        if (m.doubleWO) continue;
        const isHome = m.home === teamId;
        const isAway = m.away === teamId;
        if (!isHome && !isAway) continue;
        const opp = isHome ? m.away : m.home;
        const tg = isHome ? m.homeGoals : m.awayGoals;
        const og = isHome ? m.awayGoals : m.homeGoals;
        if (!map.has(opp)) {
          map.set(opp, { opponentId: opp, played: 0, wins: 0, draws: 0, losses: 0 });
        }
        const entry = map.get(opp)!;
        entry.played += 1;
        if (tg > og) entry.wins += 1;
        else if (tg < og) entry.losses += 1;
        else entry.draws += 1;
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.played - a.played || b.wins - a.wins)
    .slice(0, limit);
}

export interface ClubBestMatch {
  year: number;
  round: number;
  date: string;
  opponentId: string;
  isHome: boolean;
  teamGoals: number;
  opponentGoals: number;
}

export function computeClubBiggestWin(
  teamId: string,
  seasons: SeasonData[]
): ClubBestMatch | null {
  let best: ClubBestMatch | null = null;
  for (const season of seasons) {
    if (!season.teams.includes(teamId)) continue;
    for (const r of season.rounds) {
      for (const m of r.matches) {
        if (m.doubleWO) continue;
        const isHome = m.home === teamId;
        const isAway = m.away === teamId;
        if (!isHome && !isAway) continue;
        const tg = isHome ? m.homeGoals : m.awayGoals;
        const og = isHome ? m.awayGoals : m.homeGoals;
        if (tg <= og) continue;
        const diff = tg - og;
        const bestDiff = best ? best.teamGoals - best.opponentGoals : -1;
        if (
          !best ||
          diff > bestDiff ||
          (diff === bestDiff && tg > best.teamGoals) ||
          (diff === bestDiff && tg === best.teamGoals && season.year > best.year)
        ) {
          best = {
            year: season.year,
            round: r.round,
            date: m.date,
            opponentId: isHome ? m.away : m.home,
            isHome,
            teamGoals: tg,
            opponentGoals: og,
          };
        }
      }
    }
  }
  return best;
}

export function computeAllTimeRanking(
  seasons: SeasonData[],
  options: { fromYear?: number; toYear?: number; venue?: "all" | "home" | "away" } = {}
): AllTimeRankingRow[] {
  const { fromYear, toYear, venue = "all" } = options;
  const filtered = seasons.filter((s) => {
    if (fromYear && s.year < fromYear) return false;
    if (toYear && s.year > toYear) return false;
    return true;
  });

  const teamIds = new Set<string>();
  for (const s of filtered) {
    for (const t of s.teams) teamIds.add(t);
  }

  const rows: Omit<AllTimeRankingRow, "rank">[] = [];
  for (const teamId of teamIds) {
    const analytics = computeClubAnalytics(teamId, filtered, { venue });
    if (analytics.seasonsPlayed === 0) continue;
    rows.push({
      teamId,
      seasonsPlayed: analytics.seasonsPlayed,
      played: analytics.matches,
      wins: analytics.wins,
      draws: analytics.draws,
      losses: analytics.losses,
      points: analytics.points,
      goalsFor: analytics.goalsFor,
      goalsAgainst: analytics.goalsAgainst,
      goalDiff: analytics.goalDiff,
      efficiency: analytics.efficiency,
      avgPointsPerSeason: analytics.avgPointsPerSeason,
      avgGoalsForPerSeason: analytics.avgGoalsForPerSeason,
      avgGoalsForPerMatch: analytics.avgGoalsForPerMatch,
      avgPosition: analytics.avgPosition,
      titles: analytics.titles.length,
      g4Count: analytics.g4Count,
      z4Count: analytics.z4Count,
      bestFinish: analytics.bestFinish?.position ?? 20,
    });
  }

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.goalDiff - a.goalDiff;
  });

  return rows.map((r, idx) => ({ ...r, rank: idx + 1 }));
}

export function computeSeasonDetail(season: SeasonData): SeasonDetailAnalytics {
  const allRounds = getAllRoundStandings(season);
  const finalStandings = allRounds[season.totalRounds - 1];
  const firstHalf = computeStandings(season, 19, "first_half");
  const secondHalf = computeStandings(season, season.totalRounds, "second_half");
  const homeTable = computeStandings(season, season.totalRounds, "home");
  const awayTable = computeStandings(season, season.totalRounds, "away");

  let totalMatches = 0;
  let totalGoals = 0;
  let totalYellowCards = 0;
  let totalRedCards = 0;
  let hasCardData = false;
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let biggestWin: BiggestMatchRecord | null = null;
  let highestScoringMatch: BiggestMatchRecord | null = null;
  const cleanSheetsMap = new Map<string, number>();
  let highestScoringRound: { round: number; goals: number } | null = null;

  for (const r of season.rounds) {
    let roundGoals = 0;
    for (const m of r.matches) {
      if (m.doubleWO) continue;
      totalMatches += 1;
      const tot = m.homeGoals + m.awayGoals;
      const diff = Math.abs(m.homeGoals - m.awayGoals);
      totalGoals += tot;
      roundGoals += tot;

      if (m.awayGoals === 0) {
        cleanSheetsMap.set(m.home, (cleanSheetsMap.get(m.home) ?? 0) + 1);
      }
      if (m.homeGoals === 0) {
        cleanSheetsMap.set(m.away, (cleanSheetsMap.get(m.away) ?? 0) + 1);
      }

      if (m.homeYellow !== undefined || m.homeRed !== undefined) {
        hasCardData = true;
        totalYellowCards += (m.homeYellow ?? 0) + (m.awayYellow ?? 0);
        totalRedCards += (m.homeRed ?? 0) + (m.awayRed ?? 0);
      }

      if (m.homeGoals > m.awayGoals) homeWins += 1;
      else if (m.awayGoals > m.homeGoals) awayWins += 1;
      else draws += 1;

      const rec: BiggestMatchRecord = {
        year: season.year,
        round: r.round,
        date: m.date,
        home: m.home,
        away: m.away,
        homeGoals: m.homeGoals,
        awayGoals: m.awayGoals,
        goalDiff: diff,
        totalGoals: tot,
      };

      if (
        !biggestWin ||
        rec.goalDiff > biggestWin.goalDiff ||
        (rec.goalDiff === biggestWin.goalDiff && rec.totalGoals > biggestWin.totalGoals)
      ) {
        biggestWin = rec;
      }

      if (
        !highestScoringMatch ||
        rec.totalGoals > highestScoringMatch.totalGoals ||
        (rec.totalGoals === highestScoringMatch.totalGoals &&
          rec.goalDiff > highestScoringMatch.goalDiff)
      ) {
        highestScoringMatch = rec;
      }
    }
    if (
      r.round <= (season.regularRounds ?? season.totalRounds) &&
      (!highestScoringRound || roundGoals > highestScoringRound.goals)
    ) {
      highestScoringRound = { round: r.round, goals: roundGoals };
    }
  }

  const leadersByRound = allRounds.map((table, idx) => ({
    round: idx + 1,
    teamId: table[0].teamId,
    points: table[0].points,
  }));

  const leaderMap = new Map<string, number>();
  for (const item of leadersByRound) {
    leaderMap.set(item.teamId, (leaderMap.get(item.teamId) ?? 0) + 1);
  }
  const leaderCounts = Array.from(leaderMap.entries())
    .map(([teamId, rounds]) => ({ teamId, rounds }))
    .sort((a, b) => b.rounds - a.rounds);

  const bestAttack = [...finalStandings].sort(
    (a, b) => b.goalsFor - a.goalsFor || a.position - b.position
  )[0];
  const bestDefense = [...finalStandings].sort(
    (a, b) => a.goalsAgainst - b.goalsAgainst || a.position - b.position
  )[0];
  const worstAttack = [...finalStandings].sort(
    (a, b) => a.goalsFor - b.goalsFor || b.position - a.position
  )[0];
  const worstDefense = [...finalStandings].sort(
    (a, b) => b.goalsAgainst - a.goalsAgainst || b.position - a.position
  )[0];

  const cardScore = (r: StandingRow) => r.redCards * 3 + r.yellowCards;
  const mostDisciplined = hasCardData
    ? [...finalStandings].sort(
        (a, b) => cardScore(a) - cardScore(b) || a.redCards - b.redCards || a.position - b.position
      )[0]
    : null;
  const leastDisciplined = hasCardData
    ? [...finalStandings].sort(
        (a, b) => cardScore(b) - cardScore(a) || b.redCards - a.redCards || a.position - b.position
      )[0]
    : null;

  let cleanSheetsLeader: { teamId: string; count: number } | null = null;
  for (const [tid, cnt] of cleanSheetsMap.entries()) {
    if (!cleanSheetsLeader || cnt > cleanSheetsLeader.count) {
      cleanSheetsLeader = { teamId: tid, count: cnt };
    }
  }

  return {
    competitionId: season.competitionId,
    year: season.year,
    totalMatches,
    totalGoals,
    avgGoalsPerMatch: totalMatches > 0 ? totalGoals / totalMatches : 0,
    homeWins,
    draws,
    awayWins,
    homeWinPct: totalMatches > 0 ? (homeWins / totalMatches) * 100 : 0,
    drawPct: totalMatches > 0 ? (draws / totalMatches) * 100 : 0,
    awayWinPct: totalMatches > 0 ? (awayWins / totalMatches) * 100 : 0,
    champion: finalStandings[0],
    runnerUp: finalStandings[1],
    topFour: finalStandings.slice(0, 4),
    relegated: finalStandings.slice(16, 20),
    bestAttack,
    bestDefense,
    worstAttack,
    worstDefense,
    bestHome: homeTable[0],
    bestAway: awayTable[0],
    worstHome: homeTable[homeTable.length - 1],
    worstAway: awayTable[awayTable.length - 1],
    firstHalfChampion: firstHalf[0],
    secondHalfChampion: secondHalf[0],
    biggestWin,
    highestScoringMatch,
    totalYellowCards,
    totalRedCards,
    hasCardData,
    avgYellowPerMatch: hasCardData && totalMatches > 0 ? totalYellowCards / totalMatches : 0,
    avgRedPerMatch: hasCardData && totalMatches > 0 ? totalRedCards / totalMatches : 0,
    mostDisciplined,
    leastDisciplined,
    cleanSheetsLeader,
    highestScoringRound,
    leadersByRound,
    leaderCounts,
    finalStandings,
  };
}

export function computeCompetitionAnalytics(
  competitionId: string,
  seasons: SeasonData[]
): CompetitionAnalytics {
  let totalMatches = 0;
  let totalGoals = 0;
  let totalYellowCards = 0;
  let totalRedCards = 0;
  let matchesWithCardData = 0;
  let totalHomeWins = 0;
  let totalDraws = 0;
  let totalAwayWins = 0;

  let sumChampPts = 0;
  let sumFourthPts = 0;
  let sum16Pts = 0;
  let sum17Pts = 0;

  const champMap = new Map<string, number[]>();
  const seasonRows: CompetitionSeasonRow[] = [];

  let bestCampaign = { teamId: "", year: 0, points: -1, wins: 0, goalDiff: 0 };
  let worstCampaign = { teamId: "", year: 0, points: 999, wins: 0, goalDiff: 0 };
  let bestSingleAttack = { teamId: "", year: 0, goalsFor: -1 };
  let bestSingleDefense = { teamId: "", year: 0, goalsAgainst: 999 };
  let highestScoringSeason = { year: 0, totalGoals: -1, avgGoalsPerMatch: 0 };
  let lowestScoringSeason = { year: 0, totalGoals: 999999, avgGoalsPerMatch: 0 };
  let biggestWinAllTime: BiggestMatchRecord | null = null;
  let highestScoringMatchAllTime: BiggestMatchRecord | null = null;

  const allSingleDefenses: SeasonClubRecord[] = [];
  const allSingleAttacks: SeasonClubRecord[] = [];
  const allSinglePoints: SeasonClubRecord[] = [];
  const allSingleHome: SeasonClubRecord[] = [];
  const allSingleAway: SeasonClubRecord[] = [];

  for (const s of seasons) {
    const detail = computeSeasonDetail(s);
    const homeTable = computeStandings(s, s.totalRounds, "home");
    const awayTable = computeStandings(s, s.totalRounds, "away");
    const finalPosByTeam = new Map<string, number>();
    for (const r of detail.finalStandings) finalPosByTeam.set(r.teamId, r.position);

    for (const row of homeTable) {
      allSingleHome.push({
        teamId: row.teamId,
        year: s.year,
        value: row.points,
        secondary: `${row.wins}V ${row.draws}E ${row.losses}D · ${row.efficiency.toFixed(0)}%`,
        position: finalPosByTeam.get(row.teamId) ?? row.position,
      });
    }
    for (const row of awayTable) {
      allSingleAway.push({
        teamId: row.teamId,
        year: s.year,
        value: row.points,
        secondary: `${row.wins}V ${row.draws}E ${row.losses}D · ${row.efficiency.toFixed(0)}%`,
        position: finalPosByTeam.get(row.teamId) ?? row.position,
      });
    }
    totalMatches += detail.totalMatches;
    totalGoals += detail.totalGoals;
    if (detail.hasCardData) {
      totalYellowCards += detail.totalYellowCards;
      totalRedCards += detail.totalRedCards;
      matchesWithCardData += detail.totalMatches;
    }
    totalHomeWins += detail.homeWins;
    totalDraws += detail.draws;
    totalAwayWins += detail.awayWins;

    for (const row of detail.finalStandings) {
      allSingleDefenses.push({
        teamId: row.teamId,
        year: s.year,
        value: row.goalsAgainst,
        secondary: `${(row.goalsAgainst / Math.max(1, row.played)).toFixed(2)}/jogo`,
        position: row.position,
      });
      allSingleAttacks.push({
        teamId: row.teamId,
        year: s.year,
        value: row.goalsFor,
        secondary: `${(row.goalsFor / Math.max(1, row.played)).toFixed(2)}/jogo`,
        position: row.position,
      });
      allSinglePoints.push({
        teamId: row.teamId,
        year: s.year,
        value: row.points,
        secondary: `${row.wins}V · SG ${row.goalDiff >= 0 ? "+" : ""}${row.goalDiff}`,
        position: row.position,
      });
    }

    const champ = detail.champion;
    const runner = detail.runnerUp;
    const fourth = detail.finalStandings[3];
    const sixteenth = detail.finalStandings[15];
    const seventeenth = detail.finalStandings[16];

    sumChampPts += champ.points;
    sumFourthPts += fourth.points;
    sum16Pts += sixteenth.points;
    sum17Pts += seventeenth.points;

    if (!champMap.has(champ.teamId)) champMap.set(champ.teamId, []);
    champMap.get(champ.teamId)!.push(s.year);

    if (
      champ.points > bestCampaign.points ||
      (champ.points === bestCampaign.points && champ.wins > bestCampaign.wins)
    ) {
      bestCampaign = {
        teamId: champ.teamId,
        year: s.year,
        points: champ.points,
        wins: champ.wins,
        goalDiff: champ.goalDiff,
      };
    }

    const last = detail.finalStandings[detail.finalStandings.length - 1];
    if (
      last.points < worstCampaign.points ||
      (last.points === worstCampaign.points && last.goalDiff < worstCampaign.goalDiff)
    ) {
      worstCampaign = {
        teamId: last.teamId,
        year: s.year,
        points: last.points,
        wins: last.wins,
        goalDiff: last.goalDiff,
      };
    }

    if (detail.bestAttack.goalsFor > bestSingleAttack.goalsFor) {
      bestSingleAttack = {
        teamId: detail.bestAttack.teamId,
        year: s.year,
        goalsFor: detail.bestAttack.goalsFor,
      };
    }

    if (detail.bestDefense.goalsAgainst < bestSingleDefense.goalsAgainst) {
      bestSingleDefense = {
        teamId: detail.bestDefense.teamId,
        year: s.year,
        goalsAgainst: detail.bestDefense.goalsAgainst,
      };
    }

    if (detail.totalGoals > highestScoringSeason.totalGoals) {
      highestScoringSeason = {
        year: s.year,
        totalGoals: detail.totalGoals,
        avgGoalsPerMatch: detail.avgGoalsPerMatch,
      };
    }

    if (detail.totalGoals < lowestScoringSeason.totalGoals) {
      lowestScoringSeason = {
        year: s.year,
        totalGoals: detail.totalGoals,
        avgGoalsPerMatch: detail.avgGoalsPerMatch,
      };
    }

    if (
      detail.biggestWin &&
      (!biggestWinAllTime ||
        detail.biggestWin.goalDiff > biggestWinAllTime.goalDiff ||
        (detail.biggestWin.goalDiff === biggestWinAllTime.goalDiff &&
          detail.biggestWin.totalGoals > biggestWinAllTime.totalGoals))
    ) {
      biggestWinAllTime = detail.biggestWin;
    }

    if (
      detail.highestScoringMatch &&
      (!highestScoringMatchAllTime ||
        detail.highestScoringMatch.totalGoals > highestScoringMatchAllTime.totalGoals)
    ) {
      highestScoringMatchAllTime = detail.highestScoringMatch;
    }

    seasonRows.push({
      year: s.year,
      championId: champ.teamId,
      championPoints: champ.points,
      runnerUpId: runner.teamId,
      runnerUpPoints: runner.points,
      fourthPoints: fourth.points,
      sixteenthPoints: sixteenth.points,
      seventeenthPoints: seventeenth.points,
      totalGoals: detail.totalGoals,
      avgGoalsPerMatch: detail.avgGoalsPerMatch,
      relegatedIds: detail.relegated.map((r) => r.teamId),
      topFourIds: detail.topFour.map((r) => r.teamId),
    });
  }

  const n = seasons.length || 1;
  const championsTally = Array.from(champMap.entries())
    .map(([teamId, years]) => ({ teamId, titles: years.length, years }))
    .sort((a, b) => b.titles - a.titles || b.years[b.years.length - 1] - a.years[a.years.length - 1]);

  const topDefensesSingleSeason = [...allSingleDefenses]
    .sort((a, b) => a.value - b.value || a.position - b.position || b.year - a.year)
    .slice(0, 10);
  const topAttacksSingleSeason = [...allSingleAttacks]
    .sort((a, b) => b.value - a.value || a.position - b.position || b.year - a.year)
    .slice(0, 10);
  const topPointsSingleSeason = [...allSinglePoints]
    .sort((a, b) => b.value - a.value || a.position - b.position || b.year - a.year)
    .slice(0, 10);
  const worstPointsSingleSeason = [...allSinglePoints]
    .sort((a, b) => a.value - b.value || b.position - a.position || b.year - a.year)
    .slice(0, 10);
  const worstDefensesSingleSeason = [...allSingleDefenses]
    .sort((a, b) => b.value - a.value || b.position - a.position || b.year - a.year)
    .slice(0, 10);
  const worstAttacksSingleSeason = [...allSingleAttacks]
    .sort((a, b) => a.value - b.value || b.position - a.position || b.year - a.year)
    .slice(0, 10);
  const topHomeSingleSeason = [...allSingleHome]
    .sort((a, b) => b.value - a.value || a.position - b.position || b.year - a.year)
    .slice(0, 10);
  const topAwaySingleSeason = [...allSingleAway]
    .sort((a, b) => b.value - a.value || a.position - b.position || b.year - a.year)
    .slice(0, 10);
  const worstHomeSingleSeason = [...allSingleHome]
    .sort((a, b) => a.value - b.value || b.position - a.position || b.year - a.year)
    .slice(0, 10);
  const worstAwaySingleSeason = [...allSingleAway]
    .sort((a, b) => a.value - b.value || b.position - a.position || b.year - a.year)
    .slice(0, 10);

  // All-time club rankings for defense, attack, home/away, and clean sheets
  const clubIds = new Set<string>();
  for (const s of seasons) for (const t of s.teams) clubIds.add(t);
  const clubAnalyticsList = Array.from(clubIds).map((id) => computeClubAnalytics(id, seasons));
  const clubHomeList = Array.from(clubIds).map((id) =>
    computeClubAnalytics(id, seasons, { venue: "home" })
  );
  const clubAwayList = Array.from(clubIds).map((id) =>
    computeClubAnalytics(id, seasons, { venue: "away" })
  );

  const topHomeAllTime = clubHomeList
    .filter((c) => c.seasonsPlayed >= 5)
    .sort((a, b) => b.efficiency - a.efficiency || b.points - a.points)
    .slice(0, 10)
    .map((c) => ({
      teamId: c.teamId,
      seasonsPlayed: c.seasonsPlayed,
      points: c.points,
      wins: c.wins,
      played: c.matches,
      efficiency: c.efficiency,
    }));

  const topAwayAllTime = clubAwayList
    .filter((c) => c.seasonsPlayed >= 5)
    .sort((a, b) => b.efficiency - a.efficiency || b.points - a.points)
    .slice(0, 10)
    .map((c) => ({
      teamId: c.teamId,
      seasonsPlayed: c.seasonsPlayed,
      points: c.points,
      wins: c.wins,
      played: c.matches,
      efficiency: c.efficiency,
    }));

  const topDefensesAllTime = clubAnalyticsList
    .filter((c) => c.seasonsPlayed >= 5)
    .sort((a, b) => a.avgGoalsAgainstPerMatch - b.avgGoalsAgainstPerMatch)
    .slice(0, 10)
    .map((c) => ({
      teamId: c.teamId,
      seasonsPlayed: c.seasonsPlayed,
      goalsAgainst: c.goalsAgainst,
      avgGoalsAgainstPerMatch: c.avgGoalsAgainstPerMatch,
    }));

  const topAttacksAllTime = clubAnalyticsList
    .filter((c) => c.seasonsPlayed >= 1)
    .sort((a, b) => b.goalsFor - a.goalsFor)
    .slice(0, 10)
    .map((c) => ({
      teamId: c.teamId,
      seasonsPlayed: c.seasonsPlayed,
      goalsFor: c.goalsFor,
      avgGoalsForPerMatch: c.avgGoalsForPerMatch,
    }));

  const topCleanSheetsAllTime = clubAnalyticsList
    .filter((c) => c.seasonsPlayed >= 1)
    .sort((a, b) => b.cleanSheets - a.cleanSheets)
    .slice(0, 10)
    .map((c) => ({
      teamId: c.teamId,
      seasonsPlayed: c.seasonsPlayed,
      cleanSheets: c.cleanSheets,
      pct: c.matches > 0 ? (c.cleanSheets / c.matches) * 100 : 0,
    }));

  const stateRankings = computeStateRankings(seasons);

  return {
    competitionId,
    totalSeasons: seasons.length,
    totalMatches,
    totalGoals,
    avgGoalsPerMatch: totalMatches > 0 ? totalGoals / totalMatches : 0,
    totalYellowCards,
    totalRedCards,
    matchesWithCardData,
    avgYellowPerMatch: matchesWithCardData > 0 ? totalYellowCards / matchesWithCardData : 0,
    avgRedPerMatch: matchesWithCardData > 0 ? totalRedCards / matchesWithCardData : 0,
    homeWinPct: totalMatches > 0 ? (totalHomeWins / totalMatches) * 100 : 0,
    drawPct: totalMatches > 0 ? (totalDraws / totalMatches) * 100 : 0,
    awayWinPct: totalMatches > 0 ? (totalAwayWins / totalMatches) * 100 : 0,
    avgChampionPoints: sumChampPts / n,
    avgFourthPoints: sumFourthPts / n,
    avgSixteenthPoints: sum16Pts / n,
    avgSeventeenthPoints: sum17Pts / n,
    championsTally,
    bestCampaign,
    worstCampaign,
    bestSingleAttack,
    bestSingleDefense,
    highestScoringSeason,
    lowestScoringSeason,
    biggestWinAllTime,
    highestScoringMatchAllTime,
    topDefensesSingleSeason,
    topAttacksSingleSeason,
    topPointsSingleSeason,
    worstPointsSingleSeason,
    worstDefensesSingleSeason,
    worstAttacksSingleSeason,
    topHomeSingleSeason,
    topAwaySingleSeason,
    worstHomeSingleSeason,
    worstAwaySingleSeason,
    topHomeAllTime,
    topAwayAllTime,
    topDefensesAllTime,
    topAttacksAllTime,
    topCleanSheetsAllTime,
    stateRankings,
    seasons: seasonRows.reverse(),
  };
}

export function computeStateRankings(
  seasons: SeasonData[],
  options: { fromYear?: number; toYear?: number; venue?: "all" | "home" | "away" } = {}
): StateRankingRow[] {
  const { fromYear, toYear, venue = "all" } = options;
  const filtered = seasons.filter((s) => {
    if (fromYear && s.year < fromYear) return false;
    if (toYear && s.year > toYear) return false;
    return true;
  });

  const allClubs = computeAllTimeRanking(filtered, { venue });
  const byState = new Map<
    string,
    {
      clubRows: AllTimeRankingRow[];
      participations: number;
      played: number;
      wins: number;
      draws: number;
      losses: number;
      points: number;
      goalsFor: number;
      goalsAgainst: number;
      posSum: number;
      titles: number;
      g4Count: number;
      z4Count: number;
      topClubId: string;
      topClubPoints: number;
    }
  >();

  for (const club of allClubs) {
    const team = TEAMS_BY_ID[club.teamId];
    if (!team) continue;
    const uf = team.state;
    if (!byState.has(uf)) {
      byState.set(uf, {
        clubRows: [],
        participations: 0,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        points: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        posSum: 0,
        titles: 0,
        g4Count: 0,
        z4Count: 0,
        topClubId: club.teamId,
        topClubPoints: -1,
      });
    }
    const st = byState.get(uf)!;
    st.clubRows.push(club);
    st.participations += club.seasonsPlayed;
    st.played += club.played;
    st.wins += club.wins;
    st.draws += club.draws;
    st.losses += club.losses;
    st.points += club.points;
    st.goalsFor += club.goalsFor;
    st.goalsAgainst += club.goalsAgainst;
    st.posSum += club.avgPosition * club.seasonsPlayed;
    st.titles += club.titles;
    st.g4Count += club.g4Count;
    st.z4Count += club.z4Count;
    if (club.points > st.topClubPoints) {
      st.topClubPoints = club.points;
      st.topClubId = club.teamId;
    }
  }

  return Array.from(byState.entries())
    .map(([state, st]) => ({
      state,
      clubsCount: st.clubRows.length,
      participations: st.participations,
      played: st.played,
      wins: st.wins,
      draws: st.draws,
      losses: st.losses,
      points: st.points,
      goalsFor: st.goalsFor,
      goalsAgainst: st.goalsAgainst,
      goalDiff: st.goalsFor - st.goalsAgainst,
      efficiency: st.played > 0 ? (st.points / (st.played * 3)) * 100 : 0,
      avgPointsPerParticipation: st.participations > 0 ? st.points / st.participations : 0,
      avgGoalsForPerMatch: st.played > 0 ? st.goalsFor / st.played : 0,
      avgGoalsAgainstPerMatch: st.played > 0 ? st.goalsAgainst / st.played : 0,
      avgPosition: st.participations > 0 ? st.posSum / st.participations : 0,
      titles: st.titles,
      g4Count: st.g4Count,
      z4Count: st.z4Count,
      topClubId: st.topClubId,
      clubs: st.clubRows
        .sort((a, b) => b.points - a.points || b.seasonsPlayed - a.seasonsPlayed)
        .map((c) => ({
          teamId: c.teamId,
          participations: c.seasonsPlayed,
          points: c.points,
          avgPointsPerSeason: c.avgPointsPerSeason,
          played: c.played,
          wins: c.wins,
          draws: c.draws,
          losses: c.losses,
          goalsFor: c.goalsFor,
          goalsAgainst: c.goalsAgainst,
          goalDiff: c.goalDiff,
          efficiency: c.efficiency,
          avgPosition: c.avgPosition,
          titles: c.titles,
          g4Count: c.g4Count,
          z4Count: c.z4Count,
          shareOfStatePoints: st.points > 0 ? (c.points / st.points) * 100 : 0,
        })),
    }))
    .sort((a, b) => b.avgPointsPerParticipation - a.avgPointsPerParticipation || b.points - a.points);
}

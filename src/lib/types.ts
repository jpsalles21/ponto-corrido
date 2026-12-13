export interface Competition {
  id: string;
  name: string;
  shortName: string;
  country: string;
  tier: number;
  active: boolean;
  fromYear: number;
  toYear: number;
  dataDir: string;
  logo?: string;
  cbfLogo?: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  code: string;
  state: string;
  color: string;
  secondaryColor: string;
  logo?: string;
}

export interface TrophyDef {
  id: string;
  name: string;
  shortName: string;
  tier: number;
  image: string;
}

export interface ClubTrophyEntry {
  trophy: TrophyDef;
  years: number[];
  count: number;
}

export interface Match {
  home: string;
  away: string;
  homeGoals: number;
  awayGoals: number;
  date: string;
  homeYellow?: number;
  awayYellow?: number;
  homeRed?: number;
  awayRed?: number;
  doubleWO?: boolean;
  note?: string;
}

export interface RoundData {
  round: number;
  label?: string;
  matches: Match[];
}

export interface PointAdjustment {
  teamId: string;
  points: number;
  round: number;
  reason: string;
}

export interface SeasonZones {
  promotion?: [number, number];
  playoffs?: [number, number];
  libertadores?: [number, number];
  preLibertadores?: [number, number];
  sulAmericana?: [number, number];
  rebaixamento: [number, number];
}

export interface SeasonData {
  competitionId: string;
  year: number;
  totalRounds: number;
  regularRounds?: number;
  teams: string[];
  zones: SeasonZones;
  playoffPromoted?: string[];
  pointAdjustments: PointAdjustment[];
  rounds: RoundData[];
}

export type ZoneType =
  | "champion"
  | "promotion"
  | "playoffs"
  | "libertadores"
  | "pre-libertadores"
  | "sul-americana"
  | "rebaixamento"
  | "neutral";

export type FormResult = "W" | "D" | "L";

export interface ExternalQualifier {
  teamId: string;
  competition: string;
  stage: "libertadores" | "pre-libertadores";
  date: string;
  reason: string;
  fromRound: number;
}

export interface ClinchInfo {
  type: "champion" | "promoted" | "relegated";
  round: number;
  note: string;
}

export interface StandingRow {
  position: number;
  previousPosition: number | null;
  positionDelta: number; // positive = moved up, negative = moved down
  teamId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  yellowCards: number;
  redCards: number;
  efficiency: number; // 0 - 100
  form: FormResult[];
  pointAdjustment: number;
  adjustmentReason?: string;
  zone: ZoneType;
  clinch?: ClinchInfo;
  externalQualifier?: ExternalQualifier;
  qualifiedViaLeague?: "libertadores" | "pre-libertadores" | "sul-americana" | "promotion";
}

export type TableFilterMode =
  | "cumulative"
  | "first_half"
  | "second_half"
  | "home"
  | "away";

export interface ClubRoundSeasonSnapshot {
  year: number;
  position: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
}

export interface ClubRoundExtreme {
  round: number;
  bestPosition: number;
  bestYears: number[];
  worstPosition: number;
  worstYears: number[];
  avgPosition: number;
  avgPoints: number;
  bestPoints: number;
  bestPointsYears: number[];
  worstPoints: number;
  worstPointsYears: number[];
  snapshots: ClubRoundSeasonSnapshot[];
}

export interface ClubSeasonSummary {
  year: number;
  position: number;
  played: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  efficiency: number;
  roundPositions: number[];
  roundPoints: number[];
}

export interface ClubAnalytics {
  teamId: string;
  seasonsPlayed: number;
  participatedYears: number[];
  missedYears: number[];
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  efficiency: number;
  avgPointsPerSeason: number;
  avgGoalsForPerSeason: number;
  avgGoalsAgainstPerSeason: number;
  avgGoalsForPerMatch: number;
  avgGoalsAgainstPerMatch: number;
  avgPosition: number;
  titles: number[];
  runnerUps: number[];
  g4Count: number;
  g6Count: number;
  z4Count: number;
  yellowCards: number;
  redCards: number;
  matchesWithCardData: number;
  avgYellowPerMatch: number;
  avgRedPerMatch: number;
  cleanSheets: number;
  failedToScore: number;
  longestWinStreak: number;
  longestUnbeatenStreak: number;
  libertadoresViaLeagueYears: number[];
  sulAmericanaViaLeagueYears: number[];
  promotionYears: number[];
  relegationYears: number[];
  bestFinish: { position: number; years: number[] } | null;
  worstFinish: { position: number; years: number[] } | null;
  seasonSummaries: ClubSeasonSummary[];
  roundExtremes: ClubRoundExtreme[];
}

export interface HeadToHeadMatch {
  year: number;
  round: number;
  date: string;
  isHome: boolean;
  teamGoals: number;
  opponentGoals: number;
  result: FormResult;
}

export interface HeadToHeadStats {
  teamId: string;
  opponentId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  efficiency: number;
  homeWins: number;
  homeDraws: number;
  homeLosses: number;
  awayWins: number;
  awayDraws: number;
  awayLosses: number;
  matches: HeadToHeadMatch[];
}

export interface AllTimeRankingRow {
  rank: number;
  teamId: string;
  seasonsPlayed: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  efficiency: number;
  avgPointsPerSeason: number;
  avgGoalsForPerSeason: number;
  avgGoalsForPerMatch: number;
  avgPosition: number;
  titles: number;
  g4Count: number;
  z4Count: number;
  bestFinish: number;
}

export interface BiggestMatchRecord {
  year: number;
  round: number;
  date: string;
  home: string;
  away: string;
  homeGoals: number;
  awayGoals: number;
  goalDiff: number;
  totalGoals: number;
}

export interface SeasonDetailAnalytics {
  competitionId: string;
  year: number;
  totalMatches: number;
  totalGoals: number;
  avgGoalsPerMatch: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  champion: StandingRow;
  runnerUp: StandingRow;
  topFour: StandingRow[];
  relegated: StandingRow[];
  bestAttack: StandingRow;
  bestDefense: StandingRow;
  worstAttack: StandingRow;
  worstDefense: StandingRow;
  bestHome: StandingRow;
  bestAway: StandingRow;
  worstHome: StandingRow;
  worstAway: StandingRow;
  firstHalfChampion: StandingRow;
  secondHalfChampion: StandingRow;
  biggestWin: BiggestMatchRecord | null;
  highestScoringMatch: BiggestMatchRecord | null;
  totalYellowCards: number;
  totalRedCards: number;
  hasCardData: boolean;
  avgYellowPerMatch: number;
  avgRedPerMatch: number;
  mostDisciplined: StandingRow | null;
  leastDisciplined: StandingRow | null;
  cleanSheetsLeader: { teamId: string; count: number } | null;
  highestScoringRound: { round: number; goals: number } | null;
  leadersByRound: { round: number; teamId: string; points: number }[];
  leaderCounts: { teamId: string; rounds: number }[];
  finalStandings: StandingRow[];
}

export interface CompetitionSeasonRow {
  year: number;
  championId: string;
  championPoints: number;
  runnerUpId: string;
  runnerUpPoints: number;
  fourthPoints: number;
  sixteenthPoints: number;
  seventeenthPoints: number;
  totalGoals: number;
  avgGoalsPerMatch: number;
  relegatedIds: string[];
  topFourIds: string[];
}

export interface StateClubContribution {
  teamId: string;
  participations: number;
  points: number;
  avgPointsPerSeason: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  efficiency: number;
  avgPosition: number;
  titles: number;
  g4Count: number;
  z4Count: number;
  shareOfStatePoints: number;
}

export interface StateRankingRow {
  state: string;
  clubsCount: number;
  participations: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  efficiency: number;
  avgPointsPerParticipation: number;
  avgGoalsForPerMatch: number;
  avgGoalsAgainstPerMatch: number;
  avgPosition: number;
  titles: number;
  g4Count: number;
  z4Count: number;
  topClubId: string;
  clubs: StateClubContribution[];
}

export interface SeasonClubRecord {
  teamId: string;
  year: number;
  value: number;
  secondary?: string;
  position: number;
}

export interface CompetitionAnalytics {
  competitionId: string;
  totalSeasons: number;
  totalMatches: number;
  totalGoals: number;
  avgGoalsPerMatch: number;
  totalYellowCards: number;
  totalRedCards: number;
  matchesWithCardData: number;
  avgYellowPerMatch: number;
  avgRedPerMatch: number;
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  avgChampionPoints: number;
  avgFourthPoints: number;
  avgSixteenthPoints: number;
  avgSeventeenthPoints: number;
  championsTally: { teamId: string; titles: number; years: number[] }[];
  bestCampaign: { teamId: string; year: number; points: number; wins: number; goalDiff: number };
  worstCampaign: { teamId: string; year: number; points: number; wins: number; goalDiff: number };
  bestSingleAttack: { teamId: string; year: number; goalsFor: number };
  bestSingleDefense: { teamId: string; year: number; goalsAgainst: number };
  highestScoringSeason: { year: number; totalGoals: number; avgGoalsPerMatch: number };
  lowestScoringSeason: { year: number; totalGoals: number; avgGoalsPerMatch: number };
  biggestWinAllTime: BiggestMatchRecord | null;
  highestScoringMatchAllTime: BiggestMatchRecord | null;
  topDefensesSingleSeason: SeasonClubRecord[];
  topAttacksSingleSeason: SeasonClubRecord[];
  topPointsSingleSeason: SeasonClubRecord[];
  worstPointsSingleSeason: SeasonClubRecord[];
  worstDefensesSingleSeason: SeasonClubRecord[];
  worstAttacksSingleSeason: SeasonClubRecord[];
  topHomeSingleSeason: SeasonClubRecord[];
  topAwaySingleSeason: SeasonClubRecord[];
  worstHomeSingleSeason: SeasonClubRecord[];
  worstAwaySingleSeason: SeasonClubRecord[];
  topHomeAllTime: {
    teamId: string;
    seasonsPlayed: number;
    points: number;
    wins: number;
    played: number;
    efficiency: number;
  }[];
  topAwayAllTime: {
    teamId: string;
    seasonsPlayed: number;
    points: number;
    wins: number;
    played: number;
    efficiency: number;
  }[];
  topDefensesAllTime: {
    teamId: string;
    seasonsPlayed: number;
    goalsAgainst: number;
    avgGoalsAgainstPerMatch: number;
  }[];
  topAttacksAllTime: {
    teamId: string;
    seasonsPlayed: number;
    goalsFor: number;
    avgGoalsForPerMatch: number;
  }[];
  topCleanSheetsAllTime: {
    teamId: string;
    seasonsPlayed: number;
    cleanSheets: number;
    pct: number;
  }[];
  stateRankings: StateRankingRow[];
  seasons: CompetitionSeasonRow[];
}

export type PlayerPosition = "GOL" | "ZAG" | "LAT" | "VOL" | "MEI" | "ATA";

export interface PlayerStint {
  clubId?: string;
  clubName: string;
  from: string; // YYYY-MM
  to: string | null; // YYYY-MM or null (atual)
  matches?: number;
  goals?: number;
}

export interface PlayerRecord {
  id: string;
  name: string;
  fullName: string;
  position: PlayerPosition;
  nationality: string;
  birthYear: number;
  matches: number;
  goals: number;
  assists: number;
  titles: number;
  awards: string[];
  stints: PlayerStint[];
}

export interface SeasonTopScorerEntry {
  playerId: string;
  name: string;
  teamId: string;
  goals: number;
}

export interface SeasonScorersSerieA {
  year: number;
  scorers: SeasonTopScorerEntry[];
  assistLeader: {
    playerId: string;
    name: string;
    teamId: string;
    assists: number;
  };
  mvp: {
    playerId: string;
    name: string;
    teamId: string;
  };
}

export interface SeasonScorerSerieB {
  year: number;
  name: string;
  teamId: string;
  goals: number;
}

export interface TransferRecord {
  id: string;
  playerId: string;
  playerName: string;
  fromClub: string;
  fromClubId?: string;
  toClub: string;
  toClubId?: string;
  year: number;
  month: number;
  type: "compra" | "venda" | "nacional";
  feeEurMillions: number;
  feeBrlMillions: number;
  ipcaFactor: number;
  adjustedBrlMillions: number;
  inflationNote: string;
}

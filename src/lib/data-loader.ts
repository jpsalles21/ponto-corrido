import competitionsJson from "@data/competitions.json";
import teamsJson from "@data/teams.json";
import trophiesJson from "@data/trophies.json";
import externalQualifiersJson from "@data/serie-a/external-qualifiers.json";
import serieA2006 from "@data/serie-a/2006.json";
import serieA2007 from "@data/serie-a/2007.json";
import serieA2008 from "@data/serie-a/2008.json";
import serieA2009 from "@data/serie-a/2009.json";
import serieA2010 from "@data/serie-a/2010.json";
import serieA2011 from "@data/serie-a/2011.json";
import serieA2012 from "@data/serie-a/2012.json";
import serieA2013 from "@data/serie-a/2013.json";
import serieA2014 from "@data/serie-a/2014.json";
import serieA2015 from "@data/serie-a/2015.json";
import serieA2016 from "@data/serie-a/2016.json";
import serieA2017 from "@data/serie-a/2017.json";
import serieA2018 from "@data/serie-a/2018.json";
import serieA2019 from "@data/serie-a/2019.json";
import serieA2020 from "@data/serie-a/2020.json";
import serieA2021 from "@data/serie-a/2021.json";
import serieA2022 from "@data/serie-a/2022.json";
import serieA2023 from "@data/serie-a/2023.json";
import serieA2024 from "@data/serie-a/2024.json";
import serieA2025 from "@data/serie-a/2025.json";
import serieA2026 from "@data/serie-a/2026.json";
import serieB2006 from "@data/serie-b/2006.json";
import serieB2007 from "@data/serie-b/2007.json";
import serieB2008 from "@data/serie-b/2008.json";
import serieB2009 from "@data/serie-b/2009.json";
import serieB2010 from "@data/serie-b/2010.json";
import serieB2011 from "@data/serie-b/2011.json";
import serieB2012 from "@data/serie-b/2012.json";
import serieB2013 from "@data/serie-b/2013.json";
import serieB2014 from "@data/serie-b/2014.json";
import serieB2015 from "@data/serie-b/2015.json";
import serieB2016 from "@data/serie-b/2016.json";
import serieB2017 from "@data/serie-b/2017.json";
import serieB2018 from "@data/serie-b/2018.json";
import serieB2019 from "@data/serie-b/2019.json";
import serieB2020 from "@data/serie-b/2020.json";
import serieB2021 from "@data/serie-b/2021.json";
import serieB2022 from "@data/serie-b/2022.json";
import serieB2023 from "@data/serie-b/2023.json";
import serieB2024 from "@data/serie-b/2024.json";
import serieB2025 from "@data/serie-b/2025.json";
import serieB2026 from "@data/serie-b/2026.json";
import type {
  ClubTrophyEntry,
  Competition,
  ExternalQualifier,
  SeasonData,
  Team,
  TrophyDef,
} from "./types";

export const COMPETITIONS: Competition[] = competitionsJson.competitions as Competition[];

export const TEAMS: Team[] = teamsJson.teams as Team[];

export const TEAMS_BY_ID: Record<string, Team> = Object.fromEntries(
  TEAMS.map((t) => [t.id, t])
);

const SERIE_A_SEASONS: SeasonData[] = [
  serieA2006,
  serieA2007,
  serieA2008,
  serieA2009,
  serieA2010,
  serieA2011,
  serieA2012,
  serieA2013,
  serieA2014,
  serieA2015,
  serieA2016,
  serieA2017,
  serieA2018,
  serieA2019,
  serieA2020,
  serieA2021,
  serieA2022,
  serieA2023,
  serieA2024,
  serieA2025,
  serieA2026,
] as unknown as SeasonData[];

const SERIE_B_SEASONS: SeasonData[] = [
  serieB2006,
  serieB2007,
  serieB2008,
  serieB2009,
  serieB2010,
  serieB2011,
  serieB2012,
  serieB2013,
  serieB2014,
  serieB2015,
  serieB2016,
  serieB2017,
  serieB2018,
  serieB2019,
  serieB2020,
  serieB2021,
  serieB2022,
  serieB2023,
  serieB2024,
  serieB2025,
  serieB2026,
] as unknown as SeasonData[];

const SEASONS_BY_COMPETITION: Record<string, SeasonData[]> = {
  "serie-a": SERIE_A_SEASONS,
  "serie-b": SERIE_B_SEASONS,
};

export function getCompetitions(): Competition[] {
  return COMPETITIONS;
}

export function getCompetition(competitionId: string): Competition | undefined {
  return COMPETITIONS.find((c) => c.id === competitionId);
}

export function getSeasons(competitionId = "serie-a"): SeasonData[] {
  return SEASONS_BY_COMPETITION[competitionId] ?? [];
}

export function getSeason(year: number, competitionId = "serie-a"): SeasonData | undefined {
  return getSeasons(competitionId).find((s) => s.year === year);
}

export function getAvailableYears(competitionId = "serie-a"): number[] {
  return getSeasons(competitionId).map((s) => s.year);
}

export function getTeam(teamId: string): Team | undefined {
  return TEAMS_BY_ID[teamId];
}

const TROPHY_DEFS: TrophyDef[] = trophiesJson.trophies as TrophyDef[];
const CLUB_TITLES: Record<string, Record<string, number[]>> =
  trophiesJson.clubTitles as Record<string, Record<string, number[]>>;

const SERIE_A_EXTERNAL_QUALIFIERS: Record<string, ExternalQualifier[]> =
  externalQualifiersJson as Record<string, ExternalQualifier[]>;

export function getExternalQualifiers(
  year: number,
  competitionId = "serie-a"
): ExternalQualifier[] {
  if (competitionId !== "serie-a") return [];
  return SERIE_A_EXTERNAL_QUALIFIERS[String(year)] ?? [];
}

export function getClubTrophies(teamId: string): ClubTrophyEntry[] {
  const map = CLUB_TITLES[teamId];
  if (!map) return [];
  const entries: ClubTrophyEntry[] = [];
  for (const def of TROPHY_DEFS) {
    const years = map[def.id];
    if (years && years.length > 0) {
      entries.push({
        trophy: def,
        years,
        count: years.length,
      });
    }
  }
  return entries;
}

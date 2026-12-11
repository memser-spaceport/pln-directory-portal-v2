import type { ExploreTile, PortfolioTeam, PortfolioTile } from './portfolio';

/**
 * The project's directory page for a project entry; the team's directory profile
 * when the portfolio API returned it; otherwise (no uid, or a uid the API left
 * out, such as an inactive team) a directory search by name. Relative, so it
 * follows whichever environment serves the page.
 */
export function directoryUrl(team: PortfolioTeam): string {
  if (team.projectUid) return `/projects/${team.projectUid}`;
  return team.uid && team.source === 'db' ? `/teams/${team.uid}` : `/teams?searchBy=${encodeURIComponent(team.name)}`;
}

/** The directory's name where matched; marketing's otherwise (the merge already picked it). */
export function displayNameOf(team: Pick<PortfolioTeam, 'name'>): string {
  return team.name;
}

/**
 * A merged team as one map tile (LAB-3591), on the server: the fields the map, its card and the list read, and
 * `href` in place of `uid`, `projectUid` and `source`. An optional field that is undefined
 * (absent, or a DB team with none on either side) is left out: it reads the same on the client and costs no bytes.
 */
export function toPortfolioTile(team: PortfolioTeam): PortfolioTile {
  const { id, name, island, logo, startYear, endYear, oneLiner, stage, website } = team;
  return {
    id,
    name,
    island,
    logo,
    startYear,
    endYear,
    ...(oneLiner !== undefined && { oneLiner }),
    ...(stage !== undefined && { stage }),
    ...(website !== undefined && { website }),
    href: directoryUrl(team),
  };
}

/** Explore's tile: a map tile plus the row's uid, which its analytics send as `team_uid` (null when the row has none). */
export function toExploreTile(team: PortfolioTeam): ExploreTile {
  return { ...toPortfolioTile(team), ...(team.uid !== undefined && { uid: team.uid }) };
}

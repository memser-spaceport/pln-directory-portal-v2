import type { IslandId } from './islands';
import fallback from './portfolio.fallback.json';

/**
 * One map tile's team. The fallback file holds one row per tile, in the order
 * MAP_STATES indexes them (generated on 2026-10-13 from marketing's PORTFOLIO
 * and the 2026-09-29 directory name-match snapshot; edit by hand from now on).
 * `uid` is the Directory team when matched; `name` is the Directory name when
 * matched and marketing's otherwise. `projectUid` is the Directory project for
 * an entry that is a project, not a team.
 */
export type PortfolioRow = {
  id: string;
  uid?: string;
  projectUid?: string;
  name: string;
  island: IslandId;
  logo: string;
  startYear: number;
  endYear: number | null;
  oneLiner?: string;
  stage?: string;
  website?: string;
};

/**
 * A row after the merge: `db` when the portfolio API returned its uid. `directoryLogo` is the team's own Directory logo
 * in colour (the API's `logoUrl`), beside `logo`, marketing's white map tile; Home's focus-area cards pile it (LAB-3174).
 */
export type PortfolioTeam = PortfolioRow & { source: 'db' | 'fallback'; directoryLogo?: string };

/**
 * One map tile as the client gets it (LAB-3591): what the map, its card and the list draw, plus the profile link,
 * worked out on the server (`directoryUrl`). `uid`, `projectUid`, `source` and `directoryLogo` stay on the server: the
 * link is all the client made of the first three, and the focus-area logo piles are built there from the fourth.
 */
export type PortfolioTile = Pick<
  PortfolioTeam,
  'id' | 'name' | 'island' | 'logo' | 'startYear' | 'endYear' | 'oneLiner' | 'stage' | 'website'
> & { href: string };

/** Explore's tile: its analytics send the team's uid (`team_uid`) with every tile and profile event. */
export type ExploreTile = PortfolioTile & Pick<PortfolioRow, 'uid'>;

export const PORTFOLIO_FALLBACK = fallback as PortfolioRow[];

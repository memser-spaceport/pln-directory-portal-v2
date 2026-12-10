export enum TeamsQueryKeys {
  GET_ASKS = 'GET_ASKS',
  GET_TEAMS_LIST = 'GET_TEAMS_LIST',
  GET_TEAMS_FORM_OPTIONS = 'GET_TEAMS_FORM_OPTIONS',
  GET_TEAM = 'GET_TEAM',
  GET_TEAMS_PREVIEW = 'GET_TEAMS_PREVIEW',
  GET_TEAMS_STATS = 'GET_TEAMS_STATS',
}

/** The team viewers page, `/teams/{uid}/viewers` (LAB-3504). Off: the route is a 404. */
export const SHOW_TEAM_VIEWERS: boolean = process.env.NEXT_PUBLIC_SHOW_TEAM_VIEWERS !== 'false';

/** The teams list's default order (LAB-3573): a page URL without `sort` means this one. */
export const TEAMS_IMPACT_SORT = 'Impact,desc';

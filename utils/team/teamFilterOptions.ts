/** An option of a Teams filter, as the Directory API sends it: with every team in it. */
interface ApiFilterOption {
  uid: string;
  title: string;
  teams?: unknown[] | null;
}

/** An option of a Teams filter, as the filters use it. */
export interface TeamFilterOption {
  uid: string;
  title: string;
  count: number;
}

interface ApiFocusArea {
  uid: string;
  title: string;
  parentUid?: string | null;
  children?: ApiFocusArea[] | null;
  teamAncestorFocusAreas?: unknown[] | null;
}

/** A focus area of the Teams filter: its place in the tree and how many teams have it or one of its children. */
export interface TeamFocusAreaOption {
  uid: string;
  title: string;
  parentUid: string | null;
  count: number;
  children: TeamFocusAreaOption[];
}

/* The filters show a name and a count. The API also sends the teams of every option, 1.2 MB in all, so the
   `/api/teams/*` routes send these instead. The order stays the API's. */

export const toTeamFilterOptions = (options: ApiFilterOption[]): TeamFilterOption[] =>
  options.map(({ uid, title, teams }) => ({ uid, title, count: teams?.length ?? 0 }));

export const toTeamFocusAreaOptions = (focusAreas: ApiFocusArea[]): TeamFocusAreaOption[] =>
  focusAreas.map(({ uid, title, parentUid, children, teamAncestorFocusAreas }) => ({
    uid,
    title,
    parentUid: parentUid ?? null,
    count: teamAncestorFocusAreas?.length ?? 0,
    children: toTeamFocusAreaOptions(children ?? []),
  }));

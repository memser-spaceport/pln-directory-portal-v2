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

/**
 * TEMPORARY (LAB-3835). A Teams tab opened before this release keeps its old code, asks for the focus area counts on
 * every filter press, and reads them as the length of a list of teams. Without that list every focus area would show 0
 * and be greyed out until a reload. Remove this function and its two uses in the release after the one that ships it.
 */
const forPagesOpenBeforeTheRelease = (count: number) => ({ length: count });

export const toTeamFilterOptions = (options: ApiFilterOption[]): TeamFilterOption[] =>
  options.map(({ uid, title, teams }) => {
    const count = teams?.length ?? 0;
    return { uid, title, count, teams: forPagesOpenBeforeTheRelease(count) };
  });

export const toTeamFocusAreaOptions = (focusAreas: ApiFocusArea[]): TeamFocusAreaOption[] =>
  focusAreas.map(({ uid, title, parentUid, children, teamAncestorFocusAreas }) => {
    const count = teamAncestorFocusAreas?.length ?? 0;
    return {
      uid,
      title,
      parentUid: parentUid ?? null,
      count,
      children: toTeamFocusAreaOptions(children ?? []),
      teamAncestorFocusAreas: forPagesOpenBeforeTheRelease(count),
    };
  });

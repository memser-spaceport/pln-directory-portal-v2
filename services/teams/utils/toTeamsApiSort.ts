/** The page URL's `Field,dir` sort as `/v1/teams-search` takes it (`field:dir`); none leaves the API's priority order. */
export function toTeamsApiSort(urlSort?: string | null): string | undefined {
  return urlSort
    ?.split(',')
    .map((part) => part.toLowerCase())
    .join(':');
}

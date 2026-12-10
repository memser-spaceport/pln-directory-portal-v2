import { resolveTeamsSort } from './resolveTeamsSort';

/** The page URL's `Field,dir` sort as `/v1/teams-search` takes it (`field:dir`). */
export function toTeamsApiSort(urlSort?: string | null): string {
  return resolveTeamsSort(urlSort)
    .split(',')
    .map((part) => part.toLowerCase())
    .join(':');
}

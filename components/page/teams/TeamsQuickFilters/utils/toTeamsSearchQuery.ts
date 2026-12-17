import qs from 'qs';

import { PillParams } from '@/components/page/DirectoryCollections/types';

/** The pill's params as a `/v1/teams-search` query, multi-values pipe-joined as the teams list sends them. */
export function toTeamsSearchQuery(pillParams: PillParams): string {
  return qs.stringify(pillParams);
}

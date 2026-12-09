import qs from 'qs';

import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { MEMBERS_SEARCH_QS_OPTIONS } from '@/services/members/constants';

import { PillParams } from '../types';

/** The pill's params as a `/v1/members-search` query, roles split the way the members list sends them. */
export function toMembersSearchQuery(pillParams: PillParams | undefined): string | undefined {
  if (!pillParams) {
    return undefined;
  }

  return qs.stringify(
    { ...pillParams, roles: pillParams.roles?.split(URL_QUERY_VALUE_SEPARATOR) },
    MEMBERS_SEARCH_QS_OPTIONS,
  );
}

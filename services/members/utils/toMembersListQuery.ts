import qs from 'qs';

import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';

import { MEMBERS_SEARCH_QS_OPTIONS } from '../constants';
import { toMembersApiSort } from './toMembersApiSort';

/**
 * The page URL's params as a `/v1/members-search` query: the server's first page and the browser's next ones ask for
 * the same list. Topics are office hours topics, so they ask for members with office hours. An investor type asks for
 * investors.
 */
export function toMembersListQuery(searchParams: Record<string, string | undefined>): string {
  const topics = toValues(searchParams.topics);
  const investorTypes = toValues(searchParams.investorType);

  return qs.stringify(
    {
      ...searchParams,
      topics,
      hasOfficeHours: topics.length ? 'true' : toSwitch(searchParams.hasOfficeHours),
      investorType: investorTypes.length ? [...investorTypes, 'ANGEL_AND_FUND'] : [],
      isInvestor: investorTypes.length ? 'true' : toSwitch(searchParams.isInvestor),
      roles: toValues(searchParams.roles),
      researchFocusAreas: toValues(searchParams.researchFocusAreas),
      investmentFocus: toValues(searchParams.investmentFocus),
      sort: toMembersApiSort(searchParams.sort),
    },
    MEMBERS_SEARCH_QS_OPTIONS,
  );
}

function toValues(raw: string | undefined): string[] {
  return raw?.split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean) ?? [];
}

/** The API reads `false` as on for these two, so a switch that is off is not sent. */
function toSwitch(raw: string | undefined): string | undefined {
  return raw === 'false' ? undefined : raw;
}

import { encodeFilterValues } from '@/services/filters/encodeFilterValues';

import { PillParamsByKey } from '../types';
import { INVESTOR_PILL_PARAMS, RECENT_PILL_PARAMS } from '../constants';

interface Input {
  founderRoles: string[] | undefined;
  researchRoles: string[] | undefined;
}

export function getPillParams(input: Input): PillParamsByKey {
  const { founderRoles, researchRoles } = input;

  return {
    founders: toRolesParams(founderRoles),
    investors: INVESTOR_PILL_PARAMS,
    researchers: toRolesParams(researchRoles),
    recent: RECENT_PILL_PARAMS,
  };
}

function toRolesParams(roles: string[] | undefined) {
  if (!roles?.length) {
    return undefined;
  }

  return { roles: encodeFilterValues(roles) };
}

import { cache } from 'react';

import { getTeam } from '@/services/teams.service';

/**
 * The team of the "Maintained By" filter. The filter rail and the list are two slots of one page and both name it:
 * `cache` makes that one request per render.
 */
export const getMaintainingTeam = cache(async (uid: string) => {
  const response = await getTeam(uid, {
    with: 'logo,technologies,membershipSources,industryTags,fundingStage,teamMemberRoles.member',
  });
  if (response.error) return undefined;

  const team = response.data?.formatedData;
  return { uid: team?.id, name: team?.name, logo: team?.logo };
});

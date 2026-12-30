import { getFundingStages } from '@/services/common.service';
import { getTeamFilterRouterWithOptionCounters } from '@/utils/team.utils';
import { toTeamFilterOptions } from '@/utils/team/teamFilterOptions';

export const dynamic = 'force-dynamic';

export const GET = getTeamFilterRouterWithOptionCounters({
  serviceFn: getFundingStages,
  entityType: 'Team',
  errorMessage: 'Failed to fetch funding stages',
  toOptions: toTeamFilterOptions,
});

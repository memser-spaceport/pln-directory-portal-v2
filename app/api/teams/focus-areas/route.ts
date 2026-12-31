import { getFocusAreas } from '@/services/common.service';
import { getTeamFilterRouterWithOptionCounters, parseFocusAreasParams } from '@/utils/team.utils';
import { toTeamFocusAreaOptions } from '@/utils/team/teamFilterOptions';

export const dynamic = 'force-dynamic';

export const GET = getTeamFilterRouterWithOptionCounters({
  serviceFn: getFocusAreas,
  entityType: 'Team',
  errorMessage: 'Failed to fetch focus areas',
  parseParams: parseFocusAreasParams,
  toOptions: toTeamFocusAreaOptions,
});

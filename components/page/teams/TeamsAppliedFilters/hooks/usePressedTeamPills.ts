import { isRecentPillHidden } from '@/components/page/DirectoryCollections/utils/isRecentPillHidden';
import { useTeamFilterStore } from '@/services/teams';
import type { ITeamsSearchParams } from '@/types/teams.types';

import { TEAMS_RECENT_MIN_TOTAL } from '../../TeamsQuickFilters/constants';
import { useGetRecentTeamsPreview } from '../../TeamsQuickFilters/hooks/useGetRecentTeamsPreview';
import type { PillKey } from '../../TeamsQuickFilters/types';
import { getPressedTeamPill } from '../../utils/getPressedTeamPill';

/** The pill pressed now, and the one the list on screen is for. None on the Following tab, which shows no pills. */
export function usePressedTeamPills(shownSearchParams: ITeamsSearchParams) {
  const params = useTeamFilterStore((state) => state.params);
  const pressed = readPill(params);
  const shown = readPill(new URLSearchParams({ ...shownSearchParams } as Record<string, string>));
  const recent = useGetRecentTeamsPreview({ enabled: pressed === 'recent' || shown === 'recent' });
  const isRecentHidden = isRecentPillHidden(recent.data, TEAMS_RECENT_MIN_TOTAL);

  const onScreen = (pill: PillKey | null) => (pill === 'recent' && isRecentHidden ? null : pill);

  return { pressedPill: onScreen(pressed), shownPill: onScreen(shown) };
}

function readPill(params: URLSearchParams): PillKey | null {
  return params.get('followingOnly') === 'true' ? null : getPressedTeamPill(params);
}

import { isRecentPillHidden } from '@/components/page/DirectoryCollections/utils/isRecentPillHidden';
import { useTeamFilterStore } from '@/services/teams';
import type { ITeamsSearchParams } from '@/types/teams.types';

import { TEAMS_RECENT_MIN_TOTAL } from '../../TeamsQuickFilters/constants';
import { useGetRecentTeamsPreview } from '../../TeamsQuickFilters/hooks/useGetRecentTeamsPreview';
import type { PillKey } from '../../TeamsQuickFilters/types';
import { getPressedTeamPill } from '../../utils/getPressedTeamPill';

/**
 * The pill pressed now, and the one the list on screen is for. None on the Following tab, which shows no pills.
 * `urlParams` stand in for both while the store has not read the URL yet: the server's list is for that URL.
 */
export function usePressedTeamPills(shownSearchParams: ITeamsSearchParams, urlParams?: URLSearchParams) {
  const storeParams = useTeamFilterStore((state) => state.params);
  const pressed = readPill(urlParams ?? storeParams);
  const shown = readPill(urlParams ?? new URLSearchParams({ ...shownSearchParams } as Record<string, string>));
  const recent = useGetRecentTeamsPreview({ enabled: pressed === 'recent' || shown === 'recent' });
  const isRecentHidden = isRecentPillHidden(recent.data, TEAMS_RECENT_MIN_TOTAL);

  const onScreen = (pill: PillKey | null) => (pill === 'recent' && isRecentHidden ? null : pill);

  return { pressedPill: onScreen(pressed), shownPill: onScreen(shown) };
}

function readPill(params: URLSearchParams): PillKey | null {
  return params.get('followingOnly') === 'true' ? null : getPressedTeamPill(params);
}

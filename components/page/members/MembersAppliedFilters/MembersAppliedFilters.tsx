'use client';

import { useSearchParams } from 'next/navigation';

import { DirectoryAppliedFilters } from '@/components/common/filters/DirectoryAppliedFilters';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';

import { useActiveMemberFilters } from '../hooks/useActiveMemberFilters';
import { useIsMembersListStale } from '../MembersContentLoader/hooks/useIsMembersListStale';
import { PILL_FILTER_IDS, PILL_LABELS } from '../MembersQuickFilters/constants';
import { useMembersPills } from '../MembersQuickFilters/hooks/useMembersPills';

const MEMBERS_NOUN = { one: 'member', other: 'members' };

interface Props {
  totalMembers: number;
  /** The URL params the list on screen, whose total this is, was rendered for. */
  listSearchParams: Record<string, string>;
  onEmptied: () => void;
}

/** The count and the filter chips that head the members list. */
export function MembersAppliedFilters(props: Props) {
  const { totalMembers, listSearchParams, onEmptied } = props;

  // The store keeps the last visit's params until the URL is read into it.
  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  const searchParams = useSearchParams();
  const urlParams = isHydrated ? undefined : searchParams;

  const { filters, remove, clear } = useActiveMemberFilters(urlParams);
  const { pressedPill, shownPill } = useMembersPills(listSearchParams, urlParams);
  const isListStale = useIsMembersListStale(listSearchParams);

  return (
    <DirectoryAppliedFilters
      total={totalMembers}
      noun={MEMBERS_NOUN}
      isListStale={isListStale}
      filters={filters}
      pressedFilterId={pressedPill && pressedPill !== 'all' ? PILL_FILTER_IDS[pressedPill] : undefined}
      shownPillLabel={shownPill && shownPill !== 'all' ? PILL_LABELS[shownPill] : undefined}
      onRemove={remove}
      onClearAll={clear}
      onEmptied={onEmptied}
    />
  );
}

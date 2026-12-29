import { PillParams, StatLabel, SummaryHeading } from '@/components/page/DirectoryCollections/types';

import { CollectionDefinition, CollectionKey, PillKey, QuickFilterKey, StatKey } from './types';

export const PILL_ORDER: QuickFilterKey[] = ['all', 'founders', 'investors', 'researchers', 'recent'];

export const PILL_LABELS: Record<QuickFilterKey, string> = {
  all: 'All',
  founders: 'Founders',
  investors: 'Investors',
  researchers: 'Researchers',
  recent: 'New this month',
};

/**
 * The params the pills own: choosing any pill clears all of them first. The investor details count as owned
 * because they only filter investor profiles, and `investorType` turns `isInvestor` on in both list fetchers.
 */
export const PILL_OWNED_PARAMS = [
  'collection',
  'roles',
  'isInvestor',
  'investorType',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'investmentFocus',
  'isRecent',
  'teamCollection',
];

/** The id of each pill's filter in `getActiveMemberFilters`. */
export const PILL_FILTER_IDS: Record<PillKey, string> = {
  founders: 'collection',
  investors: 'collection',
  researchers: 'collection',
  recent: 'isRecent',
};

/** The `collection` values the API knows. `plStaff` has no pill any more, but an old link still filters by it. */
export const COLLECTION_FILTER_LABELS: Record<string, string> = {
  founders: PILL_LABELS.founders,
  investors: PILL_LABELS.investors,
  researchers: PILL_LABELS.researchers,
  plStaff: 'PL Staff',
};

/** The `memberCollection` values the API knows on Teams and Projects. */
export const MEMBER_COLLECTION_LABELS: Record<string, string> = {
  ...COLLECTION_FILTER_LABELS,
  recent: PILL_LABELS.recent,
};

export const RECENT_PILL_PARAMS: PillParams = { isRecent: 'true' };

export const MEMBERS_RECENT_MIN_TOTAL = 2;

/** Roles are a set: the rail's Roles checkboxes may write them in another order. */
export const SET_PILL_PARAMS = ['roles'];

export const COLLECTION_HEADINGS: Record<CollectionKey, SummaryHeading> = {
  founders: { title: 'Founders', description: 'People with a current founder role' },
  investors: { title: 'Investors', description: 'Members with an investor profile' },
  researchers: {
    title: 'Researchers',
    description: 'People with a current researcher, scientist, or professor role',
  },
};

export const COLLECTION_ORDER: CollectionKey[] = ['founders', 'investors', 'researchers'];

export const COLLECTIONS: CollectionDefinition[] = COLLECTION_ORDER.map((key) => ({
  key,
  ...COLLECTION_HEADINGS[key],
}));

export const RECENT_SUMMARY_HEADING: SummaryHeading = {
  title: 'New this month',
  description: 'Who joined in the last 30 days',
};

export const ART_SEED = 'members';

export const ALL_TITLE = 'All members';

export const STAT_ORDER: StatKey[] = ['members', 'teams', 'projects', 'officeHoursHeld'];

export const STAT_LABELS: Record<StatKey, StatLabel> = {
  members: { one: 'member', other: 'members' },
  teams: { one: 'team', other: 'teams' },
  officeHoursHeld: { one: 'office hour held', other: 'office hours held' },
  projects: { one: 'project', other: 'projects' },
};

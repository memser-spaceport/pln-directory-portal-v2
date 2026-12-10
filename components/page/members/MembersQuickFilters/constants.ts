import { PillParams, StatLabel, SummaryHeading } from '@/components/page/DirectoryCollections/types';

import { CollectionDefinition, CollectionKey, QuickFilterKey, StatKey } from './types';

export const PILL_ORDER: QuickFilterKey[] = ['all', 'founders', 'investors', 'researchers', 'recent'];

export const PILL_LABELS: Record<QuickFilterKey, string> = {
  all: 'All',
  founders: 'Founders',
  investors: 'Investors',
  researchers: 'Researchers',
  recent: 'Joined this month',
};

/**
 * The params the pills own: choosing any pill clears all of them first. The investor details count as owned
 * because they only filter investor profiles, and `investorType` turns `isInvestor` on in both list fetchers.
 */
export const PILL_OWNED_PARAMS = [
  'roles',
  'isInvestor',
  'investorType',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'investmentFocus',
  'isRecent',
];

export const INVESTOR_PILL_PARAMS: PillParams = { isInvestor: 'true' };

export const RECENT_PILL_PARAMS: PillParams = { isRecent: 'true' };

/** Roles are a set: the rail's Roles checkboxes may write them in another order. */
export const SET_PILL_PARAMS = ['roles'];

/** What the rail's Roles search would be typed with for each role-based pill. */
export const FOUNDER_ROLE_QUERY = 'founder';
export const RESEARCH_ROLE_QUERY = 'research';

/** The roles autocomplete's page size: a role pill uses the top this many roles that match its query. */
export const ROLES_LIMIT = 50;

export const COLLECTION_HEADINGS: Record<CollectionKey, SummaryHeading> = {
  founders: { title: 'Founders', description: 'Anyone with founder in their role' },
  investors: { title: 'Investors', description: 'Members with an investor profile' },
  researchers: { title: 'Researchers', description: 'Anyone with research in their role' },
};

export const COLLECTION_ORDER: CollectionKey[] = ['founders', 'investors', 'researchers'];

export const COLLECTIONS: CollectionDefinition[] = COLLECTION_ORDER.map((key) => ({
  key,
  ...COLLECTION_HEADINGS[key],
}));

export const RECENT_SUMMARY_HEADING: SummaryHeading = {
  title: 'Joined this month',
  description: 'Who joined in the last 30 days',
};

export const ART_SEED = 'members';

export const ALL_TITLE = 'All members';

export const STAT_ORDER: StatKey[] = ['members', 'teams', 'officeHoursHeld', 'projects'];

export const STAT_LABELS: Record<StatKey, StatLabel> = {
  members: { one: 'member', other: 'members' },
  teams: { one: 'team', other: 'teams' },
  officeHoursHeld: { one: 'office hour held', other: 'office hours held' },
  projects: { one: 'project', other: 'projects' },
};

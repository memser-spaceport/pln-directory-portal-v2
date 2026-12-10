import { StatLabel, SummaryHeading } from '@/components/page/DirectoryCollections/types';
import { encodeFilterValues } from '@/services/filters/encodeFilterValues';

import { CollectionDefinition, CollectionKey, PillParamsByKey, QuickFilterKey, StatKey } from './types';

export const PILL_ORDER: QuickFilterKey[] = ['all', 'startups', 'funds', 'research', 'recent'];

export const PILL_LABELS: Record<QuickFilterKey, string> = {
  all: 'All',
  startups: 'Founder-led startups',
  funds: 'Investment funds',
  research: 'Research labs',
  recent: 'Joined this month',
};

/**
 * The params the pills own: choosing any pill clears all of them first. Investment focus and check size count as
 * owned because the rail applies them to funds only.
 */
export const PILL_OWNED_PARAMS = [
  'fundingStage',
  'isFund',
  'investmentFocus',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'tags',
  'isRecent',
];

/** Multi-value pill params: the rail's checkboxes may write them in another order. */
export const SET_PILL_PARAMS = ['fundingStage', 'tags'];

/** Funding stage and tag titles as the teams filters list them. */
export const FOUNDER_LED_STAGES = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Series E'];

export const RESEARCH_TAGS = ['DeSci', 'Frontier Tech', 'BCI'];

export const PILL_PARAMS: PillParamsByKey = {
  startups: { fundingStage: encodeFilterValues(FOUNDER_LED_STAGES) },
  funds: { isFund: 'true' },
  research: { tags: encodeFilterValues(RESEARCH_TAGS) },
  recent: { isRecent: 'true' },
};

export const COLLECTION_HEADINGS: Record<CollectionKey, SummaryHeading> = {
  startups: { title: 'Founder-led startups', description: 'Teams at Pre-seed to Series E' },
  funds: { title: 'Investment funds', description: 'Teams with an investment fund profile' },
  research: { title: 'Research labs', description: 'Teams tagged DeSci, Frontier Tech or BCI' },
};

export const COLLECTION_ORDER: CollectionKey[] = ['startups', 'funds', 'research'];

export const COLLECTIONS: CollectionDefinition[] = COLLECTION_ORDER.map((key) => ({
  key,
  ...COLLECTION_HEADINGS[key],
}));

export const RECENT_SUMMARY_HEADING: SummaryHeading = {
  title: 'Joined this month',
  description: 'Teams that joined in the last 30 days',
};

export const STAT_ORDER: StatKey[] = ['teams', 'members', 'projects', 'postsThisMonth'];

export const STAT_LABELS: Record<StatKey, StatLabel> = {
  teams: { one: 'team', other: 'teams' },
  members: { one: 'member', other: 'members' },
  projects: { one: 'project', other: 'projects' },
  postsThisMonth: { one: 'post this month', other: 'posts this month' },
};

export const ART_SEED = 'teams';

export const ALL_TITLE = 'All teams';

export const DEFAULT_TEAM_LOGO = '/icons/team-default-profile.svg';

export const SUBLINE_TAG_COUNT = 2;

/** Tracked params that order or page the list, or pick the Following tab, rather than filter it. */
export const TEAMS_NON_FILTER_PARAMS = ['sort', 'page', 'followingOnly'];

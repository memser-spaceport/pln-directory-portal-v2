import { StatLabel, SummaryHeading } from '@/components/page/DirectoryCollections/types';
import { encodeFilterValues } from '@/services/filters/encodeFilterValues';

import { CollectionDefinition, CollectionKey, PillKey, PillParamsByKey, QuickFilterKey, StatKey } from './types';

export const PILL_ORDER: QuickFilterKey[] = ['all', 'startups', 'funds', 'research', 'recent'];

export const PILL_LABELS: Record<QuickFilterKey, string> = {
  all: 'All',
  startups: 'Startups',
  funds: 'Investment funds',
  research: 'R&D focused',
  recent: 'New this month',
};

/**
 * The params the pills own: choosing any pill clears all of them first. Investment focus and check size count as
 * owned because the rail applies them to funds only.
 */
export const PILL_OWNED_PARAMS = [
  'fundingStage',
  'startups',
  'isFund',
  'investmentFocus',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'tags',
  'isRecent',
];

/** Multi-value pill params: the rail's checkboxes may write them in another order. */
export const SET_PILL_PARAMS = ['fundingStage', 'tags'];

/** The id of each pill's filter in `getActiveTeamFilters`. */
export const PILL_FILTER_IDS: Record<PillKey, string> = {
  startups: 'startups',
  funds: 'isFund',
  research: 'research',
  recent: 'isRecent',
};

export const RESEARCH_TAGS = ['DeSci', 'BCI'];

/** New this month shows once two visible teams joined in the last 30 days. */
export const TEAMS_RECENT_MIN_TOTAL = 2;

export const PILL_PARAMS: PillParamsByKey = {
  startups: { startups: 'true' },
  funds: { isFund: 'true' },
  research: { tags: encodeFilterValues(RESEARCH_TAGS) },
  recent: { isRecent: 'true' },
};

/** The `teamCollection` values the API knows on Members and Projects. */
export const TEAM_COLLECTION_LABELS: Record<string, string> = {
  startups: PILL_LABELS.startups,
  funds: PILL_LABELS.funds,
  research: PILL_LABELS.research,
  recent: PILL_LABELS.recent,
};

export const COLLECTION_HEADINGS: Record<CollectionKey, SummaryHeading> = {
  startups: { title: 'Startups', description: 'Teams at Pre-seed to Series E, or Venture Investment teams' },
  funds: { title: 'Investment funds', description: 'Teams with an investment fund profile' },
  research: { title: 'R&D focused', description: 'Teams tagged DeSci or BCI' },
};

export const COLLECTION_ORDER: CollectionKey[] = ['startups', 'funds', 'research'];

export const COLLECTIONS: CollectionDefinition[] = COLLECTION_ORDER.map((key) => ({
  key,
  ...COLLECTION_HEADINGS[key],
}));

export const RECENT_SUMMARY_HEADING: SummaryHeading = {
  title: 'New this month',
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

import { SORT_OPTIONS } from '@/utils/constants';
import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';

import { MembersFilterScope, MembersFilterSection } from './types';

export const RESEARCH_FOCUS_AREAS_PARAM = 'researchFocusAreas';

/**
 * The set members actually syncs, which is NOT the store's declared
 * `trackedParams`: five of these (`stage`, `industry`, `activity`, `program`,
 * `investorType`) are missing from that list, and members filters server-side off
 * `searchParams`, so defaulting to the store would silently switch those filters
 * off.
 */
export const MEMBERS_TRACKED_PARAMS = [
  TOPICS_FILTER_PARAM_KEY,
  'roles',
  OFFICE_HOURS_FILTER_PARAM_KEY,
  'sort',
  'search',
  'isInvestor',
  'investmentFocus',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'stage',
  'industry',
  'activity',
  'program',
  'investorType',
  'isPortCoFounder',
  'isRecent',
  'collection',
  'teamCollection',
  RESEARCH_FOCUS_AREAS_PARAM,
] as const;

/** Tracked params that order the list rather than filter it. */
export const MEMBERS_NON_FILTER_PARAMS: readonly string[] = ['sort'];

export const MEMBERS_SORT_OPTIONS = [
  { value: SORT_OPTIONS.DEFAULT, label: 'Default' },
  { value: SORT_OPTIONS.ASCENDING, label: 'A-Z (Ascending)' },
  { value: SORT_OPTIONS.DESCENDING, label: 'Z-A (Descending)' },
];

/** The rail's sections, in order, for each collection. New this month and an old `collection=plStaff` link get All's set. */
export const MEMBERS_FILTER_SECTIONS: Record<MembersFilterScope, MembersFilterSection[]> = {
  all: ['officeHours', 'topics', 'roles', 'portCo', 'investors'],
  founders: ['topics', 'officeHours', 'portCo'],
  investors: ['investmentFocus', 'investorType', 'checkSize'],
  researchers: ['researchFocusArea', 'topics'],
};

export const MEMBERS_FILTER_SECTION_PARAMS: Record<MembersFilterSection, string[]> = {
  officeHours: [OFFICE_HOURS_FILTER_PARAM_KEY],
  topics: [TOPICS_FILTER_PARAM_KEY],
  roles: ['roles'],
  portCo: ['isPortCoFounder'],
  investors: ['isInvestor', 'investorType', 'minTypicalCheckSize', 'maxTypicalCheckSize', 'investmentFocus'],
  investmentFocus: ['investmentFocus'],
  investorType: ['investorType'],
  checkSize: ['minTypicalCheckSize', 'maxTypicalCheckSize'],
  researchFocusArea: [RESEARCH_FOCUS_AREAS_PARAM],
};

/** The investor types, named as `/v1/members/autocomplete/investor-types` names them in the rail. */
export const INVESTOR_TYPE_LABELS: Record<string, string> = {
  ANGEL: 'Angel Investor',
  FUND: 'Invest through fund(s)',
};

export const MEMBERS_FILTER_SCOPE_LABELS: Record<Exclude<MembersFilterScope, 'all'>, string> = {
  founders: 'Founders',
  investors: 'Investors',
  researchers: 'Researchers',
};

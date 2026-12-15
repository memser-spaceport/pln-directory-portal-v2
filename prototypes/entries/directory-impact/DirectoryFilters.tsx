'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { clsx } from 'clsx';

import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { GenericFilterToggle } from '@/components/common/filters/GenericFilterToggle';
import { FocusAreaFilter } from '@/components/core/FocusAreaFilter';
import type { TreeFilterItem } from '@/components/core/FocusAreaFilter/types';
import { FilterCheckSizeInput } from '@/components/page/members/MembersFilter/FilterCheckSizeInput';
import { FilterDivider } from '@/components/page/members/MembersFilter/FilterDivider';
import { FilterTagInput } from '@/components/form/FilterTagInput';
import { CalendarIcon } from '@/components/icons';
import fs from '@/components/page/members/MembersFilter/MembersFilter.module.scss';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';
import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import type { FilterState } from '@/services/filters/types';

import {
  FOCUS_AREAS,
  IMPACT_MEMBERS,
  IMPACT_TEAMS,
  TEAM_STAGE,
  memberInCollection,
  memberInvestorTypes,
  type ImpactMember,
  type ImpactTeam,
} from './mocks';

/**
 * The filter rails of production's Members and Teams pages (user ask,
 * 2026-12-09: "make filters the same as on our prod"), as a signed-in member
 * without admin rights sees them. Built from the same components
 * (FiltersSidePanel, FilterSection, GenericCheckboxList, GenericFilterToggle,
 * FocusAreaFilter, FilterCheckSizeInput, FilterTagInput), in the same order,
 * with the same labels and placeholders, on a mock store instead of the URL.
 *
 * Left out because a plain member doesn't see them in production: member and
 * team search (`member.search.read`), Portfolio (affinity access), Team Status
 * (directory admin), Membership Source and Priority (tier viewers).
 * Typical check size and investment focus render but filter nothing: the mock
 * people and teams carry no cheque sizes or focus lists.
 *
 * The rail follows the chosen group (Anuj's review, 2026-12-11: "These filters
 * for researcher user group doesn't make sense … investor filter under
 * researchers doesn't make sense. I would imagine the same applies to some of
 * the other groups like protocol labs staff"). `scope` is the page's pill: on
 * All, a tier or New this month the rail is production's whole rail; on a
 * collection it keeps only the sections that can narrow that group. A section
 * that leaves takes its selections with it, so nothing hidden keeps filtering.
 * The same rule runs on Teams: Company Stage only where teams have stages,
 * Investment Funds only where there are funds.
 */

/** Pills that show the whole rail: All, New this month, and option A's tiers. */
const WHOLE_RAIL = ['all', 'recent', 'portfolio', 'other'];
const isWhole = (scope: string) => WHOLE_RAIL.includes(scope);

/** Drops the selections of sections the rail no longer shows. */
function useDropHidden(scope: string, hidden: string[], params: URLSearchParams, setParam: (k: string, v?: string) => void) {
  useEffect(() => {
    hidden.forEach((k) => params.get(k) && setParam(k, undefined));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);
}

// ── Mock store ─────────────────────────────────────────────────────────────

/** A `FilterState` store, like production's Zustand ones, without the URL sync. */
function createMockFilterStore() {
  let params = new URLSearchParams();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === undefined || value === '') next.delete(key);
    else next.set(key, value);
    params = next;
    emit();
  };
  const clearParams = () => {
    params = new URLSearchParams();
    emit();
  };
  const setAllParams = (p: URLSearchParams) => {
    params = new URLSearchParams(p.toString());
    emit();
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  return function useStore<T = FilterState>(selector?: (s: FilterState) => T): T {
    const p = useSyncExternalStore(
      subscribe,
      () => params,
      () => params,
    );
    const state: FilterState = { params: p, setParam, clearParams, setAllParams, _clearImmediate: false };
    return selector ? selector(state) : (state as unknown as T);
  };
}

const useMemberFilters = createMockFilterStore();
const useTeamFilters = createMockFilterStore();

/** Selected values of one param (production's `|`-joined encoding). */
const valuesOf = (params: URLSearchParams, key: string) => decodeFilterValues(params.get(key));

/** Any of the selected values (OR within a filter); no selection passes. */
const anyOf = (selected: string[], have: string[]) => !selected.length || selected.some((v) => have.includes(v));

/** Options with real counts over the mock roster, most common first. */
function options(values: string[]) {
  const m = new Map<string, number>();
  values.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value, count]) => ({ value, count, disabled: false }));
}

export interface FilterMatch<T> {
  match: (x: T) => boolean;
  count: number;
  clear: () => void;
  /** Reads and sets one param, for controls outside the rail (the summary's office hours figure). */
  get: (key: string) => string | null;
  set: (key: string, value?: string) => void;
}

// ── Members ────────────────────────────────────────────────────────────────

const MEMBER_COUNTED = [
  OFFICE_HOURS_FILTER_PARAM_KEY,
  TOPICS_FILTER_PARAM_KEY,
  'roles',
  'isInvestor',
  'investorType',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'investmentFocus',
];

export function useMembersFilterMatch(): FilterMatch<ImpactMember> {
  const { params, setParam, clearParams } = useMemberFilters();
  return useMemo(() => {
    const oh = params.get(OFFICE_HOURS_FILTER_PARAM_KEY) === 'true';
    const topics = valuesOf(params, TOPICS_FILTER_PARAM_KEY);
    const roles = valuesOf(params, 'roles');
    const investor = params.get('isInvestor') === 'true';
    const types = valuesOf(params, 'investorType');
    return {
      match: (x) =>
        (!oh || !!x.officeHours) &&
        anyOf(
          topics,
          x.skills.map((sk) => sk.title),
        ) &&
        anyOf(roles, [x.role]) &&
        (!investor || memberInCollection(x, 'investors')) &&
        anyOf(types, memberInvestorTypes(x)),
      count: MEMBER_COUNTED.filter((k) => params.get(k)).length,
      clear: clearParams,
      get: (k) => params.get(k),
      set: setParam,
    };
  }, [params, setParam, clearParams]);
}

const getTopics = createFilterGetter(options(IMPACT_MEMBERS.flatMap((x) => x.skills.map((sk) => sk.title))));
const getRoles = createFilterGetter(options(IMPACT_MEMBERS.map((x) => x.role)));
const INVESTOR_TYPE_LABEL: Record<string, string> = { ANGEL: 'Angel', FUND: 'Fund' };
const getInvestorTypes = createFilterGetter(
  options(IMPACT_MEMBERS.flatMap(memberInvestorTypes)).sort((a, b) => a.value.localeCompare(b.value)),
  { formatLabel: (it) => INVESTOR_TYPE_LABEL[it.value] ?? it.value },
);

/** COPY-SIMPLIFY of production `MembersFilter` (no analytics). */
export function MembersFilters({ scope = 'all', onClose }: { scope?: string; onClose?: () => void }) {
  const { params, setParam, clearParams } = useMemberFilters();
  // Roles: only on the whole rail; inside a group the role is what made the group.
  const showRoles = isWhole(scope);
  // Investors: the whole rail, and the Investors group (whose pill already does "Show all Investors").
  const showInvestors = isWhole(scope) || scope === 'investors';
  useDropHidden(
    scope,
    [
      ...(showRoles ? [] : ['roles']),
      ...(showInvestors ? [] : ['isInvestor', 'investorType', 'minTypicalCheckSize', 'maxTypicalCheckSize', 'investmentFocus']),
      ...(scope === 'investors' ? ['isInvestor'] : []),
    ],
    params,
    setParam,
  );
  const [shouldClearTopicsSearch, setShouldClearTopicsSearch] = useState(false);
  const count = MEMBER_COUNTED.filter((k) => params.get(k)).length;

  return (
    <FiltersSidePanel onClose={onClose} clearParams={clearParams} appliedFiltersCount={count}>
      <FilterSection
        title="Office Hours"
        titleIcon={<CalendarIcon color="#1B4DFF" />}
        description="OH are short 1:1 calls to connect about topics of interest or help others with your expertise."
      >
        <GenericFilterToggle
          label={
            <>
              Show all members with <br /> office hours
            </>
          }
          paramKey={OFFICE_HOURS_FILTER_PARAM_KEY}
          filterStore={useMemberFilters}
          className={clsx(fs.Label, fs.toggle)}
          onChange={(checked) => {
            if (checked) {
              setParam(TOPICS_FILTER_PARAM_KEY, undefined);
              setShouldClearTopicsSearch(true);
            } else {
              setShouldClearTopicsSearch(false);
            }
          }}
        />
      </FilterSection>

      <FilterSection title="Topics">
        <GenericCheckboxList
          label="Search topics"
          paramKey={TOPICS_FILTER_PARAM_KEY}
          placeholder="E.g. AI, Staking, Product"
          filterStore={useMemberFilters}
          useGetDataHook={getTopics}
          defaultItemsToShow={0}
          shouldClearSearch={shouldClearTopicsSearch}
        />
      </FilterSection>

      {showRoles && (
        <FilterSection title="Roles">
          <GenericCheckboxList
            label="Search roles"
            paramKey="roles"
            placeholder="E.g. Founder, VP Marketing..."
            filterStore={useMemberFilters}
            useGetDataHook={getRoles}
            defaultItemsToShow={4}
          />
        </FilterSection>
      )}

      {showInvestors && (
      <FilterSection title="Investors">
        {scope !== 'investors' && (
        <GenericFilterToggle
          label="Show all Investors"
          paramKey="isInvestor"
          filterStore={useMemberFilters}
          className={clsx(fs.Label, fs.toggle)}
          onBeforeChange={(isCurrentlyChecked, set) => {
            if (!isCurrentlyChecked) {
              set('minTypicalCheckSize', undefined);
              set('maxTypicalCheckSize', undefined);
              set('investmentFocus', undefined);
              set('investorType', undefined);
            }
          }}
        />
        )}

        <GenericCheckboxList
          paramKey="investorType"
          filterStore={useMemberFilters}
          useGetDataHook={getInvestorTypes}
          defaultItemsToShow={2}
          hideSearch
          disableSorting
        />

        <FilterDivider />

        <FilterCheckSizeInput
          label="Typical Check Size"
          minParamName="minTypicalCheckSize"
          maxParamName="maxTypicalCheckSize"
          filterStore={useMemberFilters}
          allowedRange={{ min: 0, max: 5000000 }}
        />

        <FilterDivider />

        <FilterTagInput selectLabel="Investment Focus" paramKey="investmentFocus" filterStore={useMemberFilters} />
      </FilterSection>
      )}
    </FiltersSidePanel>
  );
}

// ── Teams ──────────────────────────────────────────────────────────────────

const TEAM_COUNTED = [
  'communityAffiliations',
  'focusAreas',
  'tags',
  'fundingStage',
  'isFund',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'investmentFocus',
];

/** "PL Portfolio" is a real community affiliation in production. */
const affiliationsOf = (x: ImpactTeam) => (x.portfolio ? ['PL Portfolio'] : []);
const isFund = (x: ImpactTeam) => (x.collections ?? []).includes('funds');

export function useTeamsFilterMatch(): FilterMatch<ImpactTeam> {
  const { params, setParam, clearParams } = useTeamFilters();
  return useMemo(() => {
    const affiliations = valuesOf(params, 'communityAffiliations');
    const areas = (params.get('focusAreas') ?? '').split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean);
    const tags = valuesOf(params, 'tags');
    const stages = valuesOf(params, 'fundingStage');
    const funds = params.get('isFund') === 'true';
    return {
      match: (x) =>
        anyOf(affiliations, affiliationsOf(x)) &&
        anyOf(areas, [x.focusArea]) &&
        anyOf(
          tags,
          (x.industryTags ?? []).map((t) => t.title),
        ) &&
        anyOf(stages, TEAM_STAGE[x.id] ? [TEAM_STAGE[x.id]] : []) &&
        (!funds || isFund(x)),
      count: TEAM_COUNTED.filter((k) => params.get(k)).length,
      clear: clearParams,
      get: (k) => params.get(k),
      set: setParam,
    };
  }, [params, setParam, clearParams]);
}

const getAffiliations = createFilterGetter(options(IMPACT_TEAMS.flatMap(affiliationsOf)));
const getTags = createFilterGetter(options(IMPACT_TEAMS.flatMap((x) => (x.industryTags ?? []).map((t) => t.title))));
const STAGE_ORDER = ['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Growth'];
const getStages = createFilterGetter(
  options(IMPACT_TEAMS.map((x) => TEAM_STAGE[x.id]).filter(Boolean)).sort(
    (a, b) => STAGE_ORDER.indexOf(a.value) - STAGE_ORDER.indexOf(b.value),
  ),
);

/** The four focus areas as production's tree items (no sub-areas in the mocks). */
const FOCUS_TREE: TreeFilterItem[] = FOCUS_AREAS.map((label) => ({ id: label, label, children: [] }));
const FOCUS_COUNT = Object.fromEntries(
  FOCUS_AREAS.map((a) => [a, IMPACT_TEAMS.filter((x) => x.focusArea === a).length]),
);

/** COPY-SIMPLIFY of production `TeamsFilter` (no analytics, no loader). */
export function TeamsFilters({ scope = 'all', onClose }: { scope?: string; onClose?: () => void }) {
  const { params, setParam, clearParams } = useTeamFilters();
  const count = TEAM_COUNTED.filter((k) => params.get(k)).length;
  const selectedAreas = new Set((params.get('focusAreas') ?? '').split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean));
  // Company Stage: only where teams have a stage (the whole rail, Startups).
  const showStage = isWhole(scope) || scope === 'startups';
  // Investment Funds: the whole rail, and Investment funds (whose pill already does "Show all funds").
  const showFunds = isWhole(scope) || scope === 'funds';
  const fundsOn = scope === 'funds' || params.get('isFund') === 'true';
  useDropHidden(
    scope,
    [
      ...(showStage ? [] : ['fundingStage']),
      ...(showFunds ? [] : ['isFund', 'minTypicalCheckSize', 'maxTypicalCheckSize', 'investmentFocus']),
      ...(scope === 'funds' ? ['isFund'] : []),
    ],
    params,
    setParam,
  );

  return (
    <FiltersSidePanel onClose={onClose} clearParams={clearParams} appliedFiltersCount={count}>
      <FilterSection title="Community Affiliations">
        <GenericCheckboxList
          label="Search or select community affiliations"
          paramKey="communityAffiliations"
          placeholder="E.g. FIL Dev..."
          filterStore={useTeamFilters}
          useGetDataHook={getAffiliations}
        />
      </FilterSection>

      <FilterSection title="Focus Area">
        <FocusAreaFilter
          items={FOCUS_TREE}
          selectedIds={selectedAreas}
          getCount={(item) => FOCUS_COUNT[item.label] ?? 0}
          onToggle={(item) => {
            const next = new Set(selectedAreas);
            if (next.has(item.label)) next.delete(item.label);
            else next.add(item.label);
            setParam('focusAreas', [...next].join(URL_QUERY_VALUE_SEPARATOR) || undefined);
          }}
        />
      </FilterSection>

      <FilterSection title="Tags">
        <GenericCheckboxList
          label="Search or select industry tags"
          paramKey="tags"
          placeholder="E.g. AI, DeSci, Neurotech"
          filterStore={useTeamFilters}
          useGetDataHook={getTags}
          defaultItemsToShow={5}
        />
      </FilterSection>

      {showStage && (
      <FilterSection title="Company Stage">
        <GenericCheckboxList
          paramKey="fundingStage"
          placeholder="E.g. Seed, Series A..."
          filterStore={useTeamFilters}
          useGetDataHook={getStages}
          defaultItemsToShow={10}
          hideSearch
        />
      </FilterSection>
      )}

      {showFunds && (
      <FilterSection title="Investment Funds">
        {scope !== 'funds' && (
        <>
        <GenericFilterToggle
          label="Show all funds"
          paramKey="isFund"
          filterStore={useTeamFilters}
          className={clsx(fs.Label, fs.toggle)}
          onBeforeChange={(checked, set) => {
            if (checked) {
              set('minTypicalCheckSize', undefined);
              set('maxTypicalCheckSize', undefined);
              set('investmentFocus', undefined);
            }
          }}
        />

        <FilterDivider />
        </>
        )}

        <FilterCheckSizeInput
          label="Typical Check Size"
          minParamName="minTypicalCheckSize"
          maxParamName="maxTypicalCheckSize"
          filterStore={useTeamFilters}
          allowedRange={{ min: 0, max: 5000000 }}
          disabled={!fundsOn}
        />

        <FilterDivider />

        <FilterTagInput
          selectLabel="Investment Focus"
          paramKey="investmentFocus"
          filterStore={useTeamFilters}
          placeholder="E.g. AI, Staking, Governance"
          disabled={!fundsOn}
        />
      </FilterSection>
      )}
    </FiltersSidePanel>
  );
}

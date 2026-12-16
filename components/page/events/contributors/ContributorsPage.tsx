'use client';

import clsx from 'clsx';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo } from 'react';

import { useEventsAnalytics } from '@/analytics/events.analytics';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import { CloseIcon } from '@/components/icons';
import { BackButton } from '@/components/ui/BackButton';
import {
  CONTRIBUTOR_CHIP_KEYS,
  type ContributorChipKey,
  type ContributorFilterKey,
  contributorOptions,
  type ContributorsTab,
  countContributorFilters,
  filterContributors,
  readContributorFilters,
  readContributorsTab,
} from '@/services/events/contributors';
import { useContributorsFilterStore } from '@/services/events/contributors-filters.store';
import type { ContributorPerson, ContributorTeam } from '@/services/events/contributors.types';
import { focusAreaName } from '@/services/events/focus-areas';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';
import { encodeFilterValues } from '@/services/filters/encodeFilterValues';
import { EVENTS_LIST_PATH } from '@/utils/constants';

import ep from '@/components/page/events/all-events/AllEventsPage.module.scss';
import mine from '@/components/page/events/my-submissions/MySubmissionsPage.module.scss';

import { ContributorCard } from './ContributorCard';
import { ContributorsRail } from './ContributorsRail';
import s from './ContributorsPage.module.scss';

const TAB_OPTIONS = [
  { value: 'people', label: 'People' },
  { value: 'teams', label: 'Teams' },
];

const TABS: ContributorsTab[] = ['people', 'teams'];

/** A chip's text: a focus area by its name, anything else as it is. */
const chipLabel = (key: ContributorChipKey, value: string) => (key === 'focus' ? focusAreaName(value) : value);

/**
 * The Event contributors page (LAB-3646, Polina's `prototypes/entries/events-page-redesign/ContributorsPage.tsx`):
 * People | Teams, the filter rail (search, Contributed as, Focus area, Region), the applied filters as chips, and the
 * cards. Filters live on the page's own store, cleared on each visit; the tab is the address's `?tab=`.
 */
export function ContributorsPage({
  people,
  teams,
  now,
}: {
  people: ContributorPerson[];
  teams: ContributorTeam[];
  /** The server's clock, so "Next" vs "Last" reads the same on the server and in the browser. */
  now: number;
}) {
  const analytics = useEventsAnalytics();

  // The tab is the address's: a switch writes ?tab= with replaceState, which Next feeds into useSearchParams, so Back
  // to `?tab=teams` and a link to the bare page (the navbar's) both show the tab their address names. `null`, never
  // history.state: Next ignores the address of a write that carries its own state.
  const tab = readContributorsTab(useSearchParams().get('tab'));
  const onTab = (next: ContributorsTab) => {
    if (next === tab) return;
    analytics.onEventsContributorsTabChanged({ tab: next });
    const url = new URL(window.location.href);
    if (next === 'teams') url.searchParams.set('tab', 'teams');
    else url.searchParams.delete('tab');
    window.history.replaceState(null, '', url.toString());
  };

  const { params, setParam, clearParams } = useContributorsFilterStore();
  // Each visit starts unfiltered: the store is module-level, so it is cleared when the visitor leaves. Clearing on
  // arrival instead would not reach the rail's checkbox lists, whose forms would write their old values back.
  useEffect(() => clearParams, [clearParams]);

  const filters = useMemo(() => readContributorFilters(params), [params]);
  const list = tab === 'people' ? people : teams;
  const shown = useMemo(() => filterContributors<ContributorPerson | ContributorTeam>(list, filters), [list, filters]);
  const options = useMemo(() => contributorOptions(list, filters), [list, filters]);
  const filterCount = countContributorFilters(params);

  const track = (key: ContributorFilterKey, count: number) =>
    analytics.onEventsContributorsFilterApplied({ key, count, tab });

  const onSearch = (value: string) => {
    const next = value.trim();
    if (next === (params.get('search') ?? '')) return;
    setParam('search', next || undefined);
    track('search', next ? 1 : 0);
  };

  /** Every clear control: each filter that was set is recorded as emptied, as on All Events. */
  const clearFilters = () => {
    const cleared = (['search', ...CONTRIBUTOR_CHIP_KEYS] as const).filter((key) => params.has(key));
    clearParams();
    cleared.forEach((key) => track(key, 0));
  };

  const chips = CONTRIBUTOR_CHIP_KEYS.flatMap((key) =>
    decodeFilterValues(params.get(key)).map((value) => ({ key, value })),
  );
  const removeChip = (chip: { key: ContributorChipKey; value: string }) => {
    const rest = decodeFilterValues(params.get(chip.key)).filter((v) => v !== chip.value);
    setParam(chip.key, rest.length ? encodeFilterValues(rest) : undefined);
    track(chip.key, rest.length);
  };

  const rail = (onClose?: () => void) => (
    <ContributorsRail
      tab={tab}
      search={filters.search}
      options={options}
      filterCount={filterCount}
      onSearch={onSearch}
      onChange={track}
      onClear={clearFilters}
      onClose={onClose}
    />
  );

  const content = (
    <div className={s.content}>
      <BackButton to={EVENTS_LIST_PATH} forceTo className={mine.back} />
      <header className={s.header}>
        <h1 className={mine.title}>Event contributors</h1>
        <p className={s.lede}>
          Teams and people who hosted, spoke at or sponsored an event in the last 12 months. Open a profile to see what
          else they do.
        </p>
      </header>

      {/* People | Teams: the events page's segmented switch, with counts. Below 1024px it moves into the filter bar's
          right-hand menu, as the events page's view switch does. */}
      <div className={clsx(ep.viewSwitch, s.tabs)} role="group" aria-label="Contributors">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            className={clsx(ep.viewBtn, tab === t && ep.viewBtnActive)}
            onClick={() => onTab(t)}
          >
            {t === 'people' ? 'People' : 'Teams'}
            <span className={s.tabCount}>{t === 'people' ? people.length : teams.length}</span>
          </button>
        ))}
      </div>

      <div className={s.mobileFilters}>
        <MobileFilterWrapper
          filterCount={filterCount}
          currentSort={tab}
          sortOptions={TAB_OPTIONS}
          sortByLabel="Show:"
          onSortChange={(v) => onTab(v === 'teams' ? 'teams' : 'people')}
          onClearFilters={clearFilters}
          renderFilter={(onClose) => rail(onClose)}
        />
      </div>

      {chips.length > 0 && (
        <div className={clsx(ep.chips, s.chips)} role="group" aria-label="Applied filters">
          {chips.map((chip) => (
            <button
              key={`${chip.key}:${chip.value}`}
              type="button"
              className={ep.chip}
              onClick={() => removeChip(chip)}
              aria-label={`Remove filter ${chipLabel(chip.key, chip.value)}`}
            >
              {chipLabel(chip.key, chip.value)}
              <CloseIcon width={12} height={12} className={ep.chipX} />
            </button>
          ))}
          <button type="button" className={s.clear} onClick={clearFilters}>
            Clear all
          </button>
        </div>
      )}

      <p className={s.resultLine} aria-live="polite">
        {shown.length}{' '}
        {tab === 'people' ? (shown.length === 1 ? 'person' : 'people') : shown.length === 1 ? 'team' : 'teams'}
      </p>

      {shown.length ? (
        <ul className={s.grid}>
          {shown.map((contributor) => (
            <li key={contributor.uid}>
              <ContributorCard
                contributor={contributor}
                now={now}
                onOpen={() => analytics.onEventsContributorsCardClicked({ tab })}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.empty}>
          No {tab === 'people' ? 'people' : 'teams'} match.{' '}
          <button type="button" className={s.clear} onClick={clearFilters}>
            Clear filters
          </button>
        </p>
      )}
    </div>
  );

  return (
    <div className={s.shell}>
      <DashboardPagesLayout filters={<div className={ep.railWrap}>{rail()}</div>} content={content} />
    </div>
  );
}

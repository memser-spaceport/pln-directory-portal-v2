'use client';

import clsx from 'clsx';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { useEventsAnalytics } from '@/analytics/events.analytics';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import { CloseIcon } from '@/components/icons';
import { BackButton } from '@/components/ui/BackButton';
import { PillSwitch } from '@/components/ui/PillSwitch';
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

const TAB_OPTIONS: { value: ContributorsTab; label: string }[] = [
  { value: 'people', label: 'People' },
  { value: 'teams', label: 'Teams' },
];

/* Motion (LAB-3648). The chips scale in and the rest slide over; off when the visitor asks for reduced motion. The
   People | Teams pill is PillSwitch's; the cards' entrance is CSS (see ContributorsResults). */
const CHIP_ENTER = { duration: 0.15, ease: 'easeOut', layout: { duration: 0.2, ease: 'easeInOut' } } as const;
const CHIP_EXIT = { opacity: 0, scale: 0.95, transition: { duration: 0.12, ease: 'easeOut' } } as const;
// The row is full width: scaled from its centre it would drift the last chip and Clear all sideways, so it only fades.
const ROW_EXIT = { opacity: 0, transition: CHIP_EXIT.transition } as const;

/** The cards that rise in on the first paint and on a tab switch; the rest are there at once. */
const CARDS_ANIMATED = 12;
const CARD_STAGGER_MS = 25;
/** The last animated card's delay plus its 200ms rise, and a frame or so to spare. */
const ENTRANCE_MS = (CARDS_ANIMATED - 1) * CARD_STAGGER_MS + 200 + 100;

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
  const reduceMotion = useReducedMotion();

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
    // A chip that is leaving still shows for its exit, with the handler of its last render: read the store, not that
    // render's params, so a second press on it records nothing.
    const values = decodeFilterValues(useContributorsFilterStore.getState().params.get(chip.key));
    if (!values.includes(chip.value)) return;
    const rest = values.filter((v) => v !== chip.value);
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
          Teams and people who hosted, spoke at or sponsored an event. Open a profile to see what else they do.
        </p>
      </header>

      {/* People | Teams: the events page's segmented switch, with counts. Below 1024px it moves into the filter bar's
          right-hand menu, as the events page's view switch does. Its white pill slides to the tab pressed (LAB-3648). */}
      <PillSwitch
        kind="toggle"
        label="Contributors"
        options={TAB_OPTIONS.map((option) => ({
          value: option.value,
          label: (
            <>
              {option.label}
              <span className={s.tabCount}>{option.value === 'people' ? people.length : teams.length}</span>
            </>
          ),
        }))}
        value={tab}
        onChange={onTab}
        className={clsx(ep.viewSwitch, s.tabs)}
        optionClassName={ep.viewBtn}
        activeOptionClassName={ep.viewBtnActive}
        pillClassName={ep.viewPill}
      />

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

      {/* The row leaves with the last chip (or Clear all), fading without a scale (LAB-3648 review). */}
      <AnimatePresence initial={false}>
        {chips.length > 0 && (
          <motion.div
            key="chips"
            className={clsx(ep.chips, s.chips)}
            role="group"
            aria-label="Applied filters"
            {...(reduceMotion ? {} : { exit: ROW_EXIT })}
          >
            {/* popLayout: a removed chip leaves the row at once, and the chips after it slide over (LAB-3648). */}
            <AnimatePresence mode="popLayout">
              {chips.map((chip) => (
                <motion.button
                  key={`${chip.key}:${chip.value}`}
                  type="button"
                  className={ep.chip}
                  onClick={() => removeChip(chip)}
                  aria-label={`Remove filter ${chipLabel(chip.key, chip.value)}`}
                  {...(reduceMotion
                    ? { initial: false }
                    : {
                        layout: true,
                        initial: { opacity: 0, scale: 0.95 },
                        animate: { opacity: 1, scale: 1 },
                        exit: CHIP_EXIT,
                        transition: CHIP_ENTER,
                      })}
                >
                  {chipLabel(chip.key, chip.value)}
                  <CloseIcon width={12} height={12} className={ep.chipX} />
                </motion.button>
              ))}
            </AnimatePresence>
            <motion.button
              type="button"
              className={s.clear}
              onClick={clearFilters}
              {...(reduceMotion ? { initial: false } : { layout: true, transition: CHIP_ENTER })}
            >
              Clear all
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <p className={s.resultLine} aria-live="polite">
        {shown.length}{' '}
        {tab === 'people' ? (shown.length === 1 ? 'person' : 'people') : shown.length === 1 ? 'team' : 'teams'}
      </p>

      {/* Keyed on the tab: a switch mounts it again, so the cards rise in again; a filter change keeps it. */}
      <ContributorsResults
        key={tab}
        tab={tab}
        shown={shown}
        now={now}
        onOpen={() => analytics.onEventsContributorsCardClicked({ tab })}
        onClear={clearFilters}
      />
    </div>
  );

  return (
    <div className={s.shell}>
      <DashboardPagesLayout filters={<div className={ep.railWrap}>{rail()}</div>} content={content} />
    </div>
  );
}

/**
 * The cards, or the empty state (LAB-3648 motion). The first 12 cards rise in, 25ms apart, as this mounts: on the
 * first paint and on each tab switch. The entrance is CSS, so the server's HTML plays it at first paint without
 * waiting for the page's script, and `prefers-reduced-motion` turns it off before any script runs. After it, the class
 * goes, so the cards a filter or the search brings in are there at once. The empty state fades in on its own.
 */
function ContributorsResults({
  tab,
  shown,
  now,
  onOpen,
  onClear,
}: {
  tab: ContributorsTab;
  shown: (ContributorPerson | ContributorTeam)[];
  now: number;
  onOpen: () => void;
  onClear: () => void;
}) {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), ENTRANCE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!shown.length) {
    return (
      <p className={s.empty}>
        No {tab === 'people' ? 'people' : 'teams'} match.{' '}
        <button type="button" className={s.clear} onClick={onClear}>
          Clear filters
        </button>
      </p>
    );
  }

  return (
    <ul className={s.grid}>
      {shown.map((contributor, index) => {
        const rise = entering && index < CARDS_ANIMATED;
        return (
          <li
            key={contributor.uid}
            className={rise ? s.cardEnter : undefined}
            style={rise ? { animationDelay: `${index * CARD_STAGGER_MS}ms` } : undefined}
          >
            <ContributorCard contributor={contributor} now={now} onOpen={onOpen} />
          </li>
        );
      })}
    </ul>
  );
}

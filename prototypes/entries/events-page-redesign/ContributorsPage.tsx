'use client';

/**
 * Event contributors as a page (`?page=contributors`, `&tab=teams`), 2026-12-14: "For contributors we
 * need page like this … for people and teams", with a screenshot of the R&D mock's People view.
 * Its parts, as drawn there: title + one-line lede, a search, role and region filters, and a 4-column
 * grid of cards: avatar, name, "Role · Organization", a pin + city, focus area dots, a rule, then
 * "N events" and "Last: City".
 *
 * Adapted to this product:
 *  - One page, two tabs (People | Teams): the section on the events page already holds both.
 *  - Filters in the directory's LEFT rail (2026-12-14 standup: "the filters … the same way that we have
 *    everywhere, like, on the left sidebar, you can select the focus area and all this stuff"):
 *    DashboardPagesLayout + FiltersSidePanel + FilterSection + GenericCheckboxList, as the events
 *    page's own rail, Teams and Members. Search heads the rail (a title-less FilterSection, as
 *    Members), then Contributed as (production's roles: Hosts / Speakers / Sponsors), Focus area (the
 *    four production areas) and Region (only regions somebody is in). Counts are over the tab's list.
 *    The mock's pill rows above the grid are gone. Phones: MobileFilterWrapper's Filters pill + sheet;
 *    its right-hand menu is People | Teams, as the events page puts its view switch there.
 *  - Applied filters show as removable chips above the results at every width, with Clear all
 *    (standup: a selected filter has to be visible as what it is, not only as a count).
 *  - Real photos for people (pravatar, as the section's mocks) and team logos (hostLogos, Demo Day's
 *    wall files), not initials discs. Focus area dots use the events page's area colours.
 * Mock: each contributor's role title, team, city, focus areas and last event city are derived from
 * their index; counts are the section's (contributorsMocks.ts, withContributions). Filters live on the
 * page's own store (ContributorsFilterStore.ts), cleared on each visit; only ?tab= is in the URL.
 */

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { SearchInput } from '@/components/common/filters/SearchInput';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import { BackButton } from '@/components/ui/BackButton';
import { CloseIcon } from '@/components/icons';
import mine from '@/components/page/events/my-submissions/MySubmissionsPage.module.scss';

import { countContributorFilters, useContributorsFilterStore } from './ContributorsFilterStore';
import { decodeMulti, encodeMulti } from './eventsFilterStore';
import { PEOPLE, teamWallLogo } from './contributorsMocks';
import type { TeamContribution } from './EventContributors';
import { hasRealLogo, hostLogo } from './hostLogos';
import { FOCUS_AREAS, FOCUS_COLORS } from './mocks';
import ep from './EventsPageRedesignPrototype.module.scss';
import s from './ContributorsPage.module.scss';

type Tab = 'people' | 'teams';

/** Production's role filter labels (FILTER_OPTIONS); the `role` param holds these labels. */
const ROLES = ['Hosts', 'Speakers', 'Sponsors'] as const;
type RoleLabel = (typeof ROLES)[number];

const TAB_OPTIONS = [
  { value: 'people', label: 'People' },
  { value: 'teams', label: 'Teams' },
];

const REGION_OF: Record<string, string> = {
  Lisbon: 'Europe',
  Berlin: 'Europe',
  Paris: 'Europe',
  London: 'Europe',
  'New York': 'North America',
  'San Francisco': 'North America',
  Austin: 'North America',
  Bangalore: 'Asia-Pacific',
  Singapore: 'Asia-Pacific',
  Tokyo: 'Asia-Pacific',
  'Buenos Aires': 'Latin America',
};
const REGIONS = ['Europe', 'North America', 'Asia-Pacific', 'Latin America', 'Africa & Middle East'];
const CITIES = Object.keys(REGION_OF);
const TITLES = ['Founder', 'Researcher', 'Engineer', 'Investor', 'Scientist', 'Organizer'];

interface Card {
  key: string;
  name: string;
  /** People: "Founder · Protocol Labs"; teams: nothing. */
  sub?: string;
  image: string;
  /** A white logo that needs the inverted tile. */
  darkTile?: boolean;
  round: boolean;
  href: string;
  city: string;
  focus: string[];
  hosted: number;
  spoke: number;
  sponsored: number;
  last: string;
}

/** Mock facts from an index: a city, one or two focus areas, the last event's city. */
const facts = (i: number) => {
  const city = CITIES[(i * 7) % CITIES.length];
  const a = FOCUS_AREAS[i % FOCUS_AREAS.length];
  const b = FOCUS_AREAS[(i + 2) % FOCUS_AREAS.length];
  return {
    city,
    focus: i % 3 === 0 ? [a] : [a, b],
    last: i % 4 === 0 ? 'Online' : CITIES[(i * 5 + 3) % CITIES.length],
  };
};

const roleLine = (c: Card) =>
  [c.hosted && 'Host', c.spoke && 'Speaker', c.sponsored && 'Sponsor'].filter(Boolean).join(' · ');
const total = (c: Card) => c.hosted + c.spoke + c.sponsored;
const did = (c: Card, r: RoleLabel) => (r === 'Hosts' ? c.hosted : r === 'Speakers' ? c.spoke : c.sponsored) > 0;

export function ContributorsPage({
  backHref,
  teams,
  initialTab,
}: {
  backHref: string;
  teams: TeamContribution[];
  initialTab: Tab;
}) {
  // The tab lives here and is mirrored to ?tab= (the page's URL helper only writes filter keys).
  const [tab, setTab] = useState<Tab>(initialTab);
  const onTab = (next: Tab) => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === 'teams') url.searchParams.set('tab', 'teams');
    else url.searchParams.delete('tab');
    window.history.replaceState(null, '', url.toString());
  };

  const { params, setParam, clearParams } = useContributorsFilterStore();
  // Each visit starts unfiltered (the store is module-level and would otherwise remember).
  useEffect(() => {
    clearParams();
  }, [clearParams]);
  const query = params.get('search') ?? '';
  const roles = decodeMulti(params.get('role')) as RoleLabel[];
  const focus = decodeMulti(params.get('focus'));
  const regions = decodeMulti(params.get('region'));

  const teamNames = teams.map((t) => t.name);
  const people: Card[] = useMemo(
    () =>
      PEOPLE.map((p, i) => ({
        key: p.uid,
        name: p.name,
        sub: `${TITLES[i % TITLES.length]} · ${teamNames[(i * 3) % teamNames.length]}`,
        image: p.photo,
        round: true,
        href: '/prototypes/member-profile',
        hosted: p.hosted,
        spoke: p.spoke,
        sponsored: p.sponsored,
        ...facts(i),
      })).sort((a, b) => total(b) - total(a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teams],
  );
  const teamCards: Card[] = useMemo(
    () =>
      teams
        .map((t, i) => ({
          key: t.name,
          name: t.name,
          image: hasRealLogo(t.name) ? hostLogo(t.name) : (teamWallLogo(t.name) ?? hostLogo(t.name)),
          darkTile: hasRealLogo(t.name),
          round: false,
          href: '/prototypes/team-profile',
          hosted: t.hosted,
          spoke: t.spoke,
          sponsored: t.sponsored,
          ...facts(i + 1),
        }))
        .sort((a, b) => total(b) - total(a)),
    [teams],
  );

  const list = tab === 'people' ? people : teamCards;
  const q = query.trim().toLowerCase();
  const shown = list.filter(
    (c) =>
      (!q || [c.name, c.sub ?? '', c.city].some((v) => v.toLowerCase().includes(q))) &&
      (!roles.length || roles.some((r) => did(c, r))) &&
      (!focus.length || c.focus.some((f) => focus.includes(f))) &&
      (!regions.length || regions.includes(REGION_OF[c.city])),
  );
  const filterCount = countContributorFilters(params);

  /* Rail options with counts over the tab's whole list (the events rail counts the same way);
     an option nobody matches is left out, as Region was in the pill version. */
  const options = (values: readonly string[], has: (c: Card, v: string) => boolean) =>
    values
      .map((value) => ({ value, count: list.filter((c) => has(c, value)).length, disabled: false }))
      .filter((o) => o.count > 0);
  const roleOptions = options(ROLES, (c, v) => did(c, v as RoleLabel));
  const focusOptions = options(FOCUS_AREAS, (c, v) => c.focus.includes(v));
  const regionOptions = options(REGIONS, (c, v) => REGION_OF[c.city] === v);

  const rail = (onClose?: () => void) => (
    <FiltersSidePanel onClose={onClose} clearParams={clearParams} appliedFiltersCount={filterCount}>
      {/* Search heads the rail in a title-less section, as on Members. */}
      <FilterSection>
        <SearchInput
          value={query}
          onChange={(v) => setParam('search', v.trim() || undefined)}
          placeholder={tab === 'people' ? 'Name, team or city' : 'Team or city'}
          className={s.railSearch}
        />
      </FilterSection>
      {(
        [
          ['role', 'Contributed as', roleOptions],
          ['focus', 'Focus area', focusOptions],
          ['region', 'Region', regionOptions],
        ] as const
      ).map(([key, title, opts]) => (
        <FilterSection key={key} title={title}>
          <GenericCheckboxList
            paramKey={key}
            hideSearch
            filterStore={useContributorsFilterStore}
            useGetDataHook={createFilterGetter(opts)}
            defaultItemsToShow={10}
          />
        </FilterSection>
      ))}
    </FiltersSidePanel>
  );

  /* Applied filters as removable chips above the results, at every width. Search shows in its own
     field, so it gets no chip. The events page's chip classes. */
  const chips = (['role', 'focus', 'region'] as const).flatMap((key) =>
    decodeMulti(params.get(key)).map((value) => ({ key, value })),
  );
  const removeChip = (chip: { key: string; value: string }) => {
    const rest = decodeMulti(params.get(chip.key)).filter((v) => v !== chip.value);
    setParam(chip.key, rest.length ? encodeMulti(rest) : undefined);
  };

  const content = (
    <div className={s.content}>
      <BackButton to={backHref} forceTo className={mine.back} />
      <header className={s.header}>
        <h1 className={mine.title}>Event contributors</h1>
        <p className={s.lede}>
          Teams and people who hosted, spoke at or sponsored an event in the last 12 months. Open a profile to see what
          else they do.
        </p>
      </header>

      {/* People | Teams: the events page's segmented switch, with counts. Below 1024px it moves into the
          filter bar's right-hand menu, as the events page's view switch does. */}
      <div className={clsx(ep.viewSwitch, s.tabs)} role="tablist" aria-label="Contributors">
        {(['people', 'teams'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={clsx(ep.viewBtn, tab === t && ep.viewBtnActive)}
            onClick={() => onTab(t)}
          >
            {t === 'people' ? 'People' : 'Teams'}
            <span className={s.tabCount}>{t === 'people' ? people.length : teamCards.length}</span>
          </button>
        ))}
      </div>

      <div className={s.mobileFilters}>
        <MobileFilterWrapper
          filterCount={filterCount}
          currentSort={tab}
          sortOptions={TAB_OPTIONS}
          sortByLabel="Show:"
          onSortChange={(v) => onTab(v as Tab)}
          onClearFilters={clearParams}
          renderFilter={(onClose) => rail(onClose)}
        />
      </div>

      {chips.length > 0 && (
        <div className={clsx(ep.chips, s.chips)} aria-label="Applied filters">
          {chips.map((chip) => (
            <button
              key={`${chip.key}:${chip.value}`}
              type="button"
              className={ep.chip}
              onClick={() => removeChip(chip)}
              aria-label={`Remove filter ${chip.value}`}
            >
              {chip.value}
              <CloseIcon width={12} height={12} className={ep.chipX} />
            </button>
          ))}
          <button type="button" className={s.clear} onClick={clearParams}>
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
          {shown.map((c) => (
            <li key={c.key}>
              <Link href={c.href} className={s.card}>
                <span className={s.top}>
                  <span className={clsx(s.avatar, c.round && s.avatarRound, c.darkTile && s.avatarDark)}>
                    <img src={c.image} alt="" />
                  </span>
                  <span className={s.who}>
                    <span className={s.name}>{c.name}</span>
                    {c.sub && <span className={s.sub}>{c.sub}</span>}
                  </span>
                </span>
                <span className={s.city}>
                  <PinGlyph />
                  {c.city}
                </span>
                <span className={s.focus}>
                  {c.focus.map((f) => (
                    <span key={f} className={s.focusItem}>
                      <span className={s.dot} style={{ background: FOCUS_COLORS[f] }} aria-hidden />
                      {f}
                    </span>
                  ))}
                </span>
                <span className={s.roles}>{roleLine(c)}</span>
                <span className={s.foot}>
                  <span>
                    <strong className={s.count}>{total(c)}</strong> {total(c) === 1 ? 'event' : 'events'}
                  </span>
                  <span className={s.last}>Last: {c.last}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.empty}>
          No {tab === 'people' ? 'people' : 'teams'} match.{' '}
          <button type="button" className={s.clear} onClick={clearParams}>
            Clear filters
          </button>
        </p>
      )}
    </div>
  );

  return (
    <main className={clsx(ep.shell, s.shell)}>
      <DashboardPagesLayout filters={<div className={ep.railWrap}>{rail()}</div>} content={content} />
    </main>
  );
}

function PinGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.8 8 14 8 14Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.5" r="1.6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

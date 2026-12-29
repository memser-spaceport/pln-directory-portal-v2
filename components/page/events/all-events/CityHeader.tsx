'use client';

import type { ReactNode } from 'react';

import { ArrowBackIcon } from '@/components/icons';
import { CityArt } from '@/components/page/events/EventCover/CityArt';
import { pastSpanLabel, spanLabel, type CitySummary } from '@/services/events/all-events.filters';

import name from './ViewHeader/ViewHeader.module.scss';
import s from './AllEventsPage.module.scss';

/** Known city codes (LAB-3540 section 5); any other city takes the first three letters of its name. */
const CITY_CODES: Record<string, string> = {
  'new york': 'NYC',
  'new york city': 'NYC',
  'san francisco': 'SFO',
  'los angeles': 'LAX',
  'hong kong': 'HKG',
};

/** "LIS" for Lisbon, "NYC" for New York. */
export function cityCode(city: string): string {
  const key = city.trim().toLowerCase();
  return (
    CITY_CODES[key] ??
    key
      .replace(/[^a-z]/g, '')
      .slice(0, 3)
      .toUpperCase()
  );
}

/**
 * What a city turns the top of the page into: where you are, and the way back. Its picture is the gradient art with the
 * city's three-letter code (LAB-3540 section 5), seeded by the city, so a city always gets the same art.
 */
export function CityHeader({
  city,
  summary,
  eventCount,
  zone,
  pastAsOf,
  onBack,
  follow,
}: {
  city: string;
  summary: CitySummary | undefined;
  /** The events shown under the current filters. */
  eventCount: number;
  /** The UTC offset every event in the list shares, else null: no "Times in" then (P13). */
  zone: string | null;
  /** On Past (LAB-3418): today, so a date outside this year carries its year. */
  pastAsOf?: string;
  onBack: () => void;
  /** Follow beside the name (LAB-3663, calendars on). Without it the header is as before. */
  follow?: ReactNode;
}) {
  const title = (
    <h2 id="city-title" className={s.cityHeaderTitle}>
      {city}
    </h2>
  );
  return (
    <section className={s.cityHeader} aria-labelledby="city-title">
      <button type="button" className={s.back} onClick={onBack}>
        <ArrowBackIcon width={16} height={16} />
        All cities
      </button>
      <div className={s.cityHeaderRow}>
        <CityArt seed={city.toLowerCase()} className={s.cityArt}>
          <span className={s.cityCode}>{cityCode(city)}</span>
        </CityArt>
        <div>
          {follow ? (
            <div className={name.name}>
              {title}
              {follow}
            </div>
          ) : (
            title
          )}
          <p className={s.cityHeaderMeta}>
            {eventCount} {pastAsOf ? 'past' : 'live & upcoming'} {eventCount === 1 ? 'event' : 'events'}
            {summary &&
              ` · ${
                pastAsOf
                  ? pastSpanLabel(summary.startDay, summary.endDay, pastAsOf)
                  : spanLabel(summary.startDay, summary.endDay)
              }`}
            {zone && ` · Times in ${city} time (${zone})`}
          </p>
        </div>
      </div>
    </section>
  );
}

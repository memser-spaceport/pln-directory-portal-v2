'use client';

import React, { useId } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { clsx } from 'clsx';
import { Switch } from '@base-ui-components/react/switch';

import s from '@/components/page/email-preferences/components/ForumDigest/ForumDigest.module.scss';
import c from './CalendarUpdateEmails.module.scss';
import { emailSelectStyles } from '@/components/page/email-preferences/emailSelectStyles';
import { PinGlyph } from '@/components/page/events/all-events/SideCards/SideCards';
import { IUserInfo } from '@/types/shared.types';
import { EVENT_CALENDARS_PATH } from '@/services/events/calendar-routes';
import { FOCUS_AREA_COLORS, NO_FOCUS_AREA_COLOR, focusAreaName } from '@/services/events/focus-areas';
import {
  CalendarEmailFrequency,
  CalendarEmailRow,
  useGetCalendarUpdateEmailsSetting,
} from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';
import { useUpdateCalendarUpdateEmailsSetting } from '@/services/members/hooks/useUpdateCalendarUpdateEmailsSetting';
import { useSettingsAnalytics } from '@/analytics/settings.analytics';

const loadingAt = (height: number) => {
  const Loading = () => (
    <div style={{ width: '100%' }}>
      <Skeleton height={height} width="100%" />
    </div>
  );
  return Loading;
};
// The same react-select, with a loading box as high as each select: 52 px for all calendars, 40 px for a row.
const Select = dynamic(() => import('react-select'), { ssr: false, loading: loadingAt(52) });
const RowSelect = dynamic(() => import('react-select'), { ssr: false, loading: loadingAt(40) });

type Option = { value: CalendarEmailFrequency | 'MIXED'; label: string; description?: string };

/** The three choices, as the email names them (LAB-3751 v2). */
export const FREQUENCY_OPTIONS: Option[] = [
  {
    value: 'WEEKLY',
    label: 'Weekly',
    description: 'Every Monday morning. Events coming up before then come right away.',
  },
  { value: 'INSTANT', label: 'As it happens', description: 'An email for each new or changed event.' },
  { value: 'OFF', label: 'Off', description: 'No emails. Your calendars and their notices in the directory stay.' },
];
const MIXED: Option = { value: 'MIXED', label: 'Mixed' };
const ROW_OPTIONS: Option[] = FREQUENCY_OPTIONS.map(({ value, label }) => ({ value, label }));
const optionOf = (value: CalendarEmailFrequency) => FREQUENCY_OPTIONS.find((o) => o.value === value)!;

/** What "For all calendars" shows: the one frequency every row has, or Mixed. */
export function allFrequency(rows: CalendarEmailRow[]): CalendarEmailFrequency | 'MIXED' {
  const first = rows[0]?.frequency;
  return rows.every((r) => r.frequency === first) ? first : 'MIXED';
}

const KIND_LABEL = (row: CalendarEmailRow) =>
  row.own ? 'Your calendar' : { FOCUS_AREA: 'Focus area', CITY: 'City', EVENT_CALENDAR: 'Shared calendar' }[row.kind];

/** Its name on the page: a focus area by its name, a city as is, a calendar by the name the API gives. */
export const rowName = (row: CalendarEmailRow) =>
  row.kind === 'FOCUS_AREA' ? focusAreaName(row.value) : row.kind === 'CITY' ? row.value : (row.name ?? '');

function Mark({ row }: { row: CalendarEmailRow }) {
  if (row.kind === 'CITY') {
    return (
      <span className={c.mark}>
        <PinGlyph />
      </span>
    );
  }
  const color = row.kind === 'FOCUS_AREA' ? (FOCUS_AREA_COLORS[row.value] ?? NO_FOCUS_AREA_COLOR) : NO_FOCUS_AREA_COLOR;
  return (
    <span className={c.mark}>
      <span className={c.dot} style={{ background: color }} />
    </span>
  );
}

/** "For all calendars" option with its line. Passes react-select's ref and props on (role, id, click, mouse move). */
export const OptionWithDescription = (props: {
  data: unknown;
  innerRef?: React.Ref<HTMLDivElement>;
  innerProps?: React.HTMLAttributes<HTMLDivElement>;
  isFocused?: boolean;
}) => {
  const { innerRef, innerProps, isFocused } = props;
  const data = props.data as Option;
  return (
    <div ref={innerRef} {...innerProps} className={clsx(s.option, isFocused && s.optionFocused)}>
      <div className={s.optionLabel}>{data.label}</div>
      {data.description && <div className={s.optionDesc}>{data.description}</div>}
    </div>
  );
};

/**
 * Event Calendars on the email settings page (LAB-3751 v2), shown while the backend sends calendar emails: the
 * member-wide "Event emails" switch (the footer Unsubscribe's), then "For all calendars" and one frequency per
 * calendar the member gets notices from. Each change saves at once; nothing can change until the setting has loaded.
 */
export const CalendarUpdateEmails = ({ userInfo }: { userInfo: IUserInfo }) => {
  const { mutate } = useUpdateCalendarUpdateEmailsSetting();
  const { data } = useGetCalendarUpdateEmailsSetting(userInfo.uid);
  const analytics = useSettingsAnalytics();
  const allId = useId();

  const isReady = typeof data?.calendarUpdateEmailsEnabled === 'boolean';
  const on = data?.calendarUpdateEmailsEnabled ?? false;
  // A calendar the member may no longer see has no name; it gives them no email, so it is not listed.
  const rows = (data?.calendars ?? []).filter((r) => rowName(r));
  const all = allFrequency(rows);

  const save = (change: Parameters<typeof mutate>[0]['change']) => {
    if (!userInfo.uid) return;
    mutate({ uid: userInfo.uid, change });
  };

  const handleSwitch = (checked: boolean) => {
    save({ calendarUpdateEmailsEnabled: checked });
    analytics.onCalendarUpdateEmailsToggleClicked({ calendarUpdateEmailsEnabled: checked });
  };

  const handleAll = (option: Option) => {
    if (option.value === 'MIXED' || option.value === all) return;
    save({ all: option.value });
    analytics.onCalendarEmailFrequencyChanged({ scope: 'all', frequency: option.value });
  };

  const handleRow = (row: CalendarEmailRow, option: Option) => {
    if (option.value === 'MIXED' || option.value === row.frequency) return;
    save({ calendars: [{ kind: row.kind, value: row.value, frequency: option.value }] });
    analytics.onCalendarEmailFrequencyChanged({ scope: 'calendar', frequency: option.value, kind: row.kind });
  };

  return (
    <div className={s.root} id="event-calendars">
      <div className={s.header}>Event Calendars</div>
      <div className={s.content}>
        <div className={s.toggleSection}>
          <label className={clsx(s.Label, s.toggle)}>
            Event emails
            <Switch.Root className={s.Switch} checked={on} disabled={!isReady} onCheckedChange={handleSwitch}>
              <Switch.Thumb className={s.Thumb}>
                <div className={s.dot} />
              </Switch.Thumb>
            </Switch.Root>
          </label>
          <div className={s.desc}>Emails about new and changed events in the calendars you subscribe to.</div>
        </div>

        {isReady && on && (
          <div className={s.toggleSection} data-testid="calendar-email-frequencies">
            {rows.length === 0 ? (
              <p className={c.empty}>
                You don’t subscribe to any calendar yet.{' '}
                <Link href={EVENT_CALENDARS_PATH} className={c.emptyLink}>
                  Browse calendars
                </Link>
              </p>
            ) : (
              <>
                <div className={c.allLabel} id={allId}>
                  For all calendars
                </div>
                <Select
                  aria-labelledby={allId}
                  menuPlacement="auto"
                  isSearchable={false}
                  options={FREQUENCY_OPTIONS}
                  value={all === 'MIXED' ? MIXED : optionOf(all)}
                  onChange={(o: unknown) => handleAll(o as Option)}
                  styles={emailSelectStyles('all')}
                  components={{ Option: OptionWithDescription as never }}
                />
                {all === 'MIXED' && <div className={s.desc}>Your calendars have different settings.</div>}
                <ul className={c.rows}>
                  {rows.map((row) => (
                    <li key={`${row.kind}:${row.value}`} className={c.row} data-testid="calendar-email-row">
                      <div className={c.name}>
                        <Mark row={row} />
                        <div className={c.nameText}>
                          <span className={c.title} title={rowName(row)}>
                            {rowName(row)}
                          </span>
                          <span className={c.kind}>{KIND_LABEL(row)}</span>
                        </div>
                      </div>
                      <div className={c.select}>
                        <RowSelect
                          aria-label={`Emails from ${rowName(row)}`}
                          menuPlacement="auto"
                          isSearchable={false}
                          options={ROW_OPTIONS}
                          value={ROW_OPTIONS.find((o) => o.value === row.frequency)}
                          onChange={(o: unknown) => handleRow(row, o as Option)}
                          styles={emailSelectStyles('row')}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

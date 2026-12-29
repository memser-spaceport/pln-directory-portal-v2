'use client';

import { useState } from 'react';
import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { CalendarBlankIcon, NotePencilIcon } from '@/components/icons';
import { useIsMobile } from '@/hooks/useIsMobile';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';

import { ActionsAreaOption } from '../profile-shared/ActionsArea';
import aa from '../profile-shared/ActionsArea.module.scss';
import local from '../home-refactor/HomeRefactorPrototype.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';
import {
  JOIN_LABEL,
  PLATFORM_LABEL,
  dayOfMonth,
  monthShort,
  repeatLine,
  timeRange,
  weekdayDate,
  type GroupSession,
} from './mocks';
import s from './GroupOfficeHours.module.scss';

export type Seat = 'member' | 'signed-out' | 'owner';

/**
 * Group office hours: talks the member hosts on Zoom or X, open to the
 * network. One more option in the profile's "Meet <name>" card, after the
 * 1:1 office hours — the card already answers "how do I get time with this
 * person", and a group session is one more answer to it (design-thinking
 * lesson 3: extend the section that owns the question).
 *
 * Each upcoming session is a row with the events' date tile, the topic, and
 * its facts (date, time, where, how often). One press per row:
 *   - signed-in member: Add to calendar (the invite carries the join link);
 *     while the session is live, Join on Zoom / Join the Space instead;
 *   - signed out: Sign in to join — the topic and time are public, the link
 *     is not;
 *   - the host: Edit.
 * No RSVP and no "N going": Zoom and X own registration, and LabOS has no
 * attendance record for an online session.
 *
 * Paint: Schedule Meeting stays the card's only brand fill (lessons 20, 25);
 * every press here is the DS bordered neutral, and "Live" is the success Badge.
 */
export function GroupSessionsOption({
  seat,
  firstName,
  upcoming,
  past,
  liveId,
  onAdd,
  onEdit,
  ownCard = false,
}: {
  seat: Seat;
  firstName: string;
  upcoming: GroupSession[];
  past: GroupSession[];
  /** The session that is on right now, if any. */
  liveId: string | null;
  onAdd: () => void;
  onEdit: (session: GroupSession) => void;
  /** A profile section of its own instead of an option in the Meet card (profile-simplified, Tabs). */
  ownCard?: boolean;
}) {
  const isMobile = useIsMobile();
  const size = isMobile ? 's' : 'xs';
  const [added, setAdded] = useState<string[]>([]);
  const owner = seat === 'owner';
  const pastWithRecording = past.filter((p) => p.recordingUrl);
  // Visitors see past sessions only when there is something to watch.
  const pastShown = owner ? past : pastWithRecording;

  // A visitor with nothing coming up sees no option at all: nothing to join.
  if (!owner && upcoming.length === 0) return null;

  const lede = owner ? (
    <>Talks you host on Zoom or X Spaces. Members see the next ones here and can add them to their calendar.</>
  ) : (
    <>Talks {firstName} hosts on Zoom and X. Anyone in the network can join.</>
  );
  const addPress = owner ? (
    <Button style="border" variant="neutral" size={size} className={aa.secondaryPress} onClick={onAdd}>
      <PlusGlyph className={aa.pressGlyph} />
      <span>Add a session</span>
    </Button>
  ) : undefined;
  const body = (
    <>
      {upcoming.length > 0 && (
        <ul className={s.sessions}>
          {upcoming.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              live={session.id === liveId}
              press={
                owner ? (
                  <Button
                    style="border"
                    variant="neutral"
                    size={size}
                    className={aa.secondaryPress}
                    aria-label={`Edit ${session.topic}`}
                    onClick={() => onEdit(session)}
                  >
                    <NotePencilIcon className={aa.pressGlyph} aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                ) : seat === 'signed-out' ? (
                  <Button style="border" variant="neutral" size={size} onClick={() => undefined}>
                    Sign in to join
                  </Button>
                ) : session.id === liveId ? (
                  <Button
                    style="border"
                    variant="neutral"
                    size={size}
                    onClick={() => window.open(session.link, '_blank', 'noopener')}
                  >
                    {JOIN_LABEL[session.platform]} ↗
                  </Button>
                ) : added.includes(session.id) ? (
                  <span className={s.receipt}>✓ In your calendar</span>
                ) : (
                  <Button
                    style="border"
                    variant="neutral"
                    size={size}
                    className={aa.secondaryPress}
                    onClick={() => setAdded((ids) => [...ids, session.id])}
                  >
                    <CalendarBlankIcon className={aa.pressGlyph} aria-hidden="true" />
                    <span>Add to calendar</span>
                  </Button>
                )
              }
            />
          ))}
        </ul>
      )}

      {pastShown.length > 0 && (
        <div className={s.past}>
          <p className={mp.ohGroupLabel}>Past sessions</p>
          <ul className={s.pastList}>
            {pastShown.map((session) => (
              <li key={session.id} className={s.pastRow}>
                <span className={s.pastDate}>{weekdayDate(session.date)}</span>
                <span className={s.pastTopic}>{session.topic}</span>
                {session.recordingUrl && (
                  <a className={s.pastLink} href={session.recordingUrl} target="_blank" rel="noopener noreferrer">
                    Recording ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );

  if (ownCard) {
    return (
      <DetailsSection classes={{ root: mp.card }}>
        <DetailsSectionHeader title="Group sessions">{addPress}</DetailsSectionHeader>
        <DetailsSectionGreyContentContainer>
          <div className={aa.option}>
            <p className={aa.optionLede}>{lede}</p>
            {body}
          </div>
        </DetailsSectionGreyContentContainer>
      </DetailsSection>
    );
  }

  return (
    <ActionsAreaOption title="Group sessions" lede={lede} press={addPress}>
      {body}
    </ActionsAreaOption>
  );
}

/**
 * The plus for "add a thing" doors: a bare cross, not the DS circled
 * `PlusIcon` (design-thinking lesson 8). Drawn on a 16 grid at a 1.25 stroke so
 * at 16px it matches the Phosphor-regular pencil and calendar beside it.
 */
function PlusGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

function SessionRow({ session, live, press }: { session: GroupSession; live: boolean; press: React.ReactNode }) {
  const series = repeatLine(session);
  return (
    <li className={s.session}>
      <span className={clsx(local.dateTile, s.dateTile)} aria-hidden>
        <span className={local.dateMonth}>{monthShort(session.date)}</span>
        <span className={local.dateDay}>{dayOfMonth(session.date)}</span>
      </span>
      <div className={s.sessionText}>
        <p className={s.sessionTitle}>
          {live && (
            <Badge variant="success" className={s.liveBadge}>
              Live
            </Badge>
          )}
          {session.topic}
        </p>
        <p className={s.sessionMeta}>
          {weekdayDate(session.date)} · {timeRange(session.time, session.minutes)} · {PLATFORM_LABEL[session.platform]}
        </p>
        {series && <p className={s.sessionMeta}>{series}</p>}
        {session.description && <p className={s.sessionNote}>{session.description}</p>}
      </div>
      <div className={s.sessionPress}>{press}</div>
    </li>
  );
}

'use client';

import clsx from 'clsx';
import { CalendarBlankIcon } from '@/components/icons';
// Production's glossy primary (OfficeHoursView), as the member profile prototype draws Schedule Meeting.
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import type { useRequestIntro } from '../intro-shared/useRequestIntro';
import type { Researcher } from './mocks';

type Props = {
  researcher: Researcher;
  intro: ReturnType<typeof useRequestIntro>;
  /** xs: the profile header cluster (34px). s: the drawer and the phone row (38px). */
  size: 'xs' | 's';
  className?: string;
};

/**
 * The profile's ONE contact press, by the member profile's rule (design standup
 * 2026-09-28): office hours → Schedule Meeting; none → Request an intro, as the
 * glossy primary. Never both. Shared by the drawer and the profile page.
 */
export const ContactPress = ({ researcher: r, intro, size, className }: Props) =>
  r.officeHours ? (
    <button
      type="button"
      className={clsx(office.primaryButton, mp.scheduleBtn, size === 's' && mp.scheduleBtnS, className)}
      onClick={() => window.open(r.officeHours, '_blank', 'noopener')}
    >
      <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
      Schedule Meeting
    </button>
  ) : (
    <RequestIntroButton
      requested={intro.requested(r.id)}
      onClick={() => intro.request({ uid: r.id, name: r.name, kind: 'member' })}
      name={r.name}
      size={size}
      className={className}
    />
  );

import Link from 'next/link';

import { EVENTS_SUBMIT_PATH } from '@/utils/events-submit';

import s from './AddTeamEventLink.module.scss';

export function AddTeamEventLink() {
  return (
    <Link href={EVENTS_SUBMIT_PATH} className={s.link}>
      Add event
    </Link>
  );
}

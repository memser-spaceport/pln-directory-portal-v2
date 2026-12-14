import clsx from 'clsx';
import Link from 'next/link';

import s from './InviteThemCopy.module.scss';

export const INVITE_THEM_URL = '/settings/invite';

interface Props {
  className?: string;
  testId?: string;
  /** Called when the viewer clicks "Invite them." (for example, to close a dropdown). */
  onClick?: () => void;
}

/** LAB-3398: the shared no-results copy for a member search. It opens Settings → Invite. */
export function InviteThemCopy({ className, testId = 'invite-them-copy', onClick }: Props) {
  return (
    <p className={clsx(s.root, className)} data-testid={testId}>
      Can’t find them? They may not be on LabOS yet.{' '}
      <Link href={INVITE_THEM_URL} className={s.link} onClick={onClick}>
        Invite them.
      </Link>
    </p>
  );
}

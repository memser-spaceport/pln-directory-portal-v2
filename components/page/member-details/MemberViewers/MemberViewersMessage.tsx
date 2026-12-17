'use client';

import { useRouter } from 'next/navigation';

import { MemberViewersHeader } from './MemberViewersHeader';

import s from '@/components/page/team-details/TeamViewers/TeamViewers.module.scss';

interface Props {
  memberUid: string;
  /** The profile's name; `null` when it could not be looked up. */
  memberName: string | null;
  /** `forbidden`: the API refused this visitor (403): it is not their profile. `error`: anything else went wrong. */
  kind: 'forbidden' | 'error';
}

/**
 * The page without a list: someone else's profile, or a failed load. Neither names a viewer or sends an event.
 * The F1 messages with member copy (LAB-3547; not in Figma, Polina reviews).
 */
export function MemberViewersMessage({ memberUid, memberName, kind }: Props) {
  const router = useRouter();

  if (kind === 'forbidden') {
    const name = memberName || 'this member';
    return (
      <div className={s.page}>
        <MemberViewersHeader
          memberUid={memberUid}
          backLabel={memberName || 'profile'}
          title={memberName ? `Who viewed ${memberName}’s profile` : 'Who viewed this profile'}
          subtitle={`Only ${name} can see who viewed their profile.`}
        />
      </div>
    );
  }

  return (
    <div className={s.page}>
      <MemberViewersHeader
        memberUid={memberUid}
        backLabel="your profile"
        title="Who viewed your profile"
        subtitle="We couldn't load this page."
      />
      <div className={s.main}>
        <button type="button" className={s.secondaryButton} onClick={() => router.refresh()}>
          Try again
        </button>
      </div>
    </div>
  );
}

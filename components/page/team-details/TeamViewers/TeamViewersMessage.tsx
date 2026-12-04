'use client';

import { useRouter } from 'next/navigation';

import { TeamViewersHeader } from './TeamViewersHeader';

import s from './TeamViewers.module.scss';

interface Props {
  teamUid: string;
  teamName: string;
  /** `forbidden`: the API refused this visitor (403). `error`: anything else went wrong. */
  kind: 'forbidden' | 'error';
}

/**
 * The page without a list: a visitor who is not a member of the team or a
 * directory admin (LAB-3534), or a failed load. Neither names a viewer or sends an event.
 * States not in Figma (LAB-3504 design; Polina reviews).
 */
export function TeamViewersMessage({ teamUid, teamName, kind }: Props) {
  const router = useRouter();

  if (kind === 'forbidden') {
    return (
      <div className={s.page}>
        <TeamViewersHeader
          teamUid={teamUid}
          teamName={teamName}
          subtitle={`Only ${teamName}’s team members can see who viewed its team profile.`}
        />
      </div>
    );
  }

  return (
    <div className={s.page}>
      <TeamViewersHeader teamUid={teamUid} teamName={teamName} subtitle="We couldn't load this page." />
      <div className={s.main}>
        <button type="button" className={s.secondaryButton} onClick={() => router.refresh()}>
          Try again
        </button>
      </div>
    </div>
  );
}

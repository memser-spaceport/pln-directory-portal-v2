'use client';

import clsx from 'clsx';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';

import { CANDIDATE_POOL } from './candidatePool';
// The lead's launch modal is the same announcement from the other side: same card, same peek at the pool.
import a from './CandidatesAnnouncementModal.module.scss';
import s from './CandidatesVisibilityModal.module.scss';
import { CANDIDATES_AI_MATCH, CANDIDATES_WHO_SEES } from './candidatesVisibilityCopy';
/** Two pool rows under the aspirant's own, cut by the fade: "you, among others". */
const OTHERS = CANDIDATE_POOL.slice(0, 2);

/** Anuj's sequence (#47): profile made → details move you up → hear from teams / apply. */
function steps(hasCv: boolean) {
  return [
    { title: 'Create your profile', description: 'You are on the list among other candidates.' },
    {
      title: hasCv ? 'Add more details' : 'Add your CV',
      description: 'More details move you higher among qualified candidates.',
    },
    { title: 'Hear from teams', description: 'Apply to roles, or teams reach out to you.' },
  ];
}

/**
 * **"How teams find your profile"**: a one-time explainer for a Job Aspirant (2026-12-23; reshaped
 * from a "founders can find you" announcement after Anuj's review #46/#47). The aspirant's side of
 * `CandidatesAnnouncementModal`, so it wears that card.
 *
 * The picture is their own row as a founder sees it, on top of two other people, so "you, among
 * others" is shown, not described. The steps are a plain numbered 1-2-3: how it works, not a
 * progress timeline.
 *
 * Shown once to the `job-aspirant` viewer: right after sign-up (when the apply drawer closes), or on
 * the first board visit. Closing it any way counts as seen. After that, `CandidatesVisibilityBanner`
 * in the board's banner slot carries the same copy (`candidatesVisibilityCopy.ts`).
 */
export function CandidatesVisibilityModal({
  isOpen,
  name,
  role,
  location,
  hasCv,
  onClose,
  onOpenProfile,
}: {
  isOpen: boolean;
  name: string;
  role: string;
  location: string;
  hasCv: boolean;
  onClose: () => void;
  onOpenProfile: () => void;
}) {
  const roleLine = [role, location].filter(Boolean).join(' · ');

  return (
    <Modal isOpen={isOpen} onClose={onClose} lockScroll inertBackground ariaLabelledBy="candidates-visibility-title">
      <div className={clsx(rc.modal, a.card)}>
        <button type="button" className={clsx(rc.closeButton, a.close)} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>

        <div className={clsx(a.preview, s.preview)} aria-label="Preview of your row on Candidates">
          <ul className={a.rows}>
            <li className={clsx(a.row, s.me)}>
              <img className={a.avatar} src={getDefaultAvatar(undefined)} alt="" width={32} height={32} />
              <span className={a.who}>
                <span className={clsx(a.name, s.nameLine)}>
                  {name}
                  <Badge variant="brand">You</Badge>
                </span>
                {roleLine && <span className={a.meta}>{roleLine}</span>}
                {hasCv ? (
                  <span className={a.line}>
                    <span className={a.spark}>✦</span>
                    <span>An AI summary of your CV</span>
                  </span>
                ) : (
                  <span className={clsx(a.line, s.lineEmpty)}>No CV yet, so no summary</span>
                )}
              </span>
              {hasCv && <Badge className={a.cv}>CV</Badge>}
            </li>
            {OTHERS.map((c) => (
              <li key={c.id} className={a.row} aria-hidden="true">
                <img className={a.avatar} src={c.avatar} alt="" width={32} height={32} />
                <span className={a.who}>
                  <span className={a.name}>{c.name}</span>
                  <span className={a.meta}>
                    {c.title} · {c.location}
                  </span>
                </span>
                {c.cv && <Badge className={a.cv}>CV</Badge>}
              </li>
            ))}
          </ul>
        </div>

        <div className={a.body}>
          <Badge variant="brand" className={a.badge}>
            New
          </Badge>
          <h2 id="candidates-visibility-title" className={rc.title}>
            How teams find your profile
          </h2>
          {/* Who and how in the paragraph; "add more details" is step 2's to say, so it isn't said twice. */}
          <p className={rc.desc}>
            {CANDIDATES_WHO_SEES} {CANDIDATES_AI_MATCH}
          </p>
          {/* Numbered, not a timeline (Polina, 2026-12-23): it explains how the page works, not where the
              person is in a process, so no done/current states. */}
          <ol className={s.steps}>
            {steps(hasCv).map((step, i) => (
              <li key={step.title} className={s.step}>
                <span className={s.num}>{i + 1}</span>
                <span className={s.stepTitle}>{step.title}</span>
                <span className={s.stepText}>{step.description}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className={clsx(rc.actions, a.actions)}>
          <Button style="border" variant="primary" className={a.action} onClick={onClose}>
            Not now
          </Button>
          <Button style="fill" variant="primary" className={a.action} onClick={onOpenProfile}>
            {hasCv ? 'Keep your profile up to date' : 'Add your CV'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

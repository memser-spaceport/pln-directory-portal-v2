'use client';

import clsx from 'clsx';
import { useEffect } from 'react';

import { Badge } from '@/components/common/Badge';
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';
import type { ListedCandidate } from '@/components/page/jobs/hooks/useJobBoardViewer';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { profileActionLabel } from '@/services/members/hooks/useHasStoredCv';

import { AnnouncementModal, type AnnouncementCloseMethod } from './AnnouncementModal';
import { PROFILE_VISIBILITY_TITLE_ID } from './openDialogs';
import { PREVIEW_PEOPLE } from './previewPeople';
import s from './CandidatesAnnouncementModal.module.scss';
import v from './ProfileVisibilityModal.module.scss';

/**
 * Whether the member's own row says if they have an AI summary, as in the prototype. Off until everyone gets the
 * summaries of LAB-3740: until then "An AI summary of your CV" and "No CV yet, so no summary" promise what is not there.
 */
const SHOW_AI_SUMMARY_LINE: boolean = false;

// Mount inside the portal so a pending chunk or an unopened dialog cannot count as a view.
function ModalImpression({ onShow }: { onShow: () => void }) {
  useEffect(onShow, [onShow]);
  return null;
}

/** "How teams find your profile" (LAB-3747), ported from the job-board prototype. */
export function ProfileVisibilityModal({
  isOpen,
  candidate,
  hasCv,
  onClose,
  onShow,
  onOpenProfile,
}: {
  isOpen: boolean;
  candidate: ListedCandidate;
  /** `null` when we could not find out: then nothing here says whether there is a CV. */
  hasCv: boolean | null;
  onClose: (method: AnnouncementCloseMethod) => void;
  onShow: () => void;
  onOpenProfile: () => void;
}) {
  const defaultAvatar = useDefaultAvatar(candidate.name);
  const steps = [
    { title: 'Create your profile', text: 'You are on the list among other candidates.' },
    {
      title: hasCv === false ? 'Add your CV' : 'Add more details',
      text: 'More details move you higher among qualified candidates.',
    },
    { title: 'Hear from teams', text: 'Apply to roles, or teams reach out to you.' },
  ];

  return (
    <AnnouncementModal
      isOpen={isOpen}
      onClose={onClose}
      titleId={PROFILE_VISIBILITY_TITLE_ID}
      title="How teams find your profile"
      actionLabel={profileActionLabel(hasCv)}
      onAction={onOpenProfile}
      closeClassName={v.close}
      preview={
        <div className={clsx(s.preview, v.preview)} aria-hidden="true">
          <ul className={s.rows}>
            <li className={clsx(s.row, v.me)}>
              <img className={s.avatar} src={candidate.imageUrl || defaultAvatar} alt="" width={32} height={32} />
              <span className={s.who}>
                <span className={clsx(s.name, v.nameLine)}>
                  <span className={v.myName}>{candidate.name}</span>
                  <Badge variant="brand" className={s.cv}>
                    You
                  </Badge>
                </span>
                {candidate.role && <span className={s.meta}>{candidate.role}</span>}
                {SHOW_AI_SUMMARY_LINE && hasCv === true && (
                  <span className={v.line}>
                    <span className={v.spark}>✦</span>
                    <span>An AI summary of your CV</span>
                  </span>
                )}
                {SHOW_AI_SUMMARY_LINE && hasCv === false && (
                  <span className={clsx(v.line, v.lineEmpty)}>No CV yet, so no summary</span>
                )}
              </span>
              {hasCv === true && <Badge className={s.cv}>CV</Badge>}
            </li>
            {PREVIEW_PEOPLE.slice(0, 2).map((person) => (
              <li key={person.name} className={s.row}>
                <img className={s.avatar} src={person.photo} alt="" width={32} height={32} />
                <span className={s.who}>
                  <span className={s.name}>{person.name}</span>
                  <span className={s.meta}>
                    {person.title} · {person.location}
                  </span>
                </span>
                <Badge className={s.cv}>CV</Badge>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      {isOpen && <ModalImpression onShow={onShow} />}
      <p className={rc.desc}>
        Only eligible founders, team leads and recruiters see your profile among others on the Candidates page. We use
        AI to match you to their open roles.
      </p>
      <ol className={v.steps}>
        {steps.map((step, index) => (
          <li key={step.title} className={v.step}>
            <span className={v.num} aria-hidden="true">
              {index + 1}
            </span>
            <span className={v.stepTitle}>{step.title}</span>
            <span className={v.stepText}>{step.text}</span>
          </li>
        ))}
      </ol>
    </AnnouncementModal>
  );
}

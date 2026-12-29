'use client';

import { useEffect } from 'react';

import { Badge } from '@/components/common/Badge';
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';

import { AnnouncementModal, type AnnouncementCloseMethod } from './AnnouncementModal';
import { ANNOUNCEMENT_TITLE_ID } from './openDialogs';
import { PREVIEW_PEOPLE } from './previewPeople';
import s from './CandidatesAnnouncementModal.module.scss';

// Mount inside the portal so a pending chunk or a dialog that is not open cannot count as a view.
function ModalImpression({ onShow }: { onShow: () => void }) {
  useEffect(onShow, [onShow]);
  return null;
}

/** The Candidates launch announcement (LAB-3729), ported from the job-board prototype. */
export function CandidatesAnnouncementModal({
  isOpen,
  onClose,
  onShow,
  onBrowse,
}: {
  isOpen: boolean;
  onClose: (method: AnnouncementCloseMethod) => void;
  onShow: () => void;
  onBrowse: () => void;
}) {
  return (
    <AnnouncementModal
      isOpen={isOpen}
      onClose={onClose}
      titleId={ANNOUNCEMENT_TITLE_ID}
      title="Find candidates for your roles"
      actionLabel="Browse candidates"
      onAction={onBrowse}
      preview={
        <div className={s.preview} aria-hidden="true">
          <ul className={s.rows}>
            {PREVIEW_PEOPLE.map((person) => (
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
        The Job Board has a new Candidates page. It lists job seekers from outside the PL network. Each person created a
        job profile and is open to hearing from network teams. You can filter by your open roles, read their CVs and
        reach out with one message.
      </p>
    </AnnouncementModal>
  );
}

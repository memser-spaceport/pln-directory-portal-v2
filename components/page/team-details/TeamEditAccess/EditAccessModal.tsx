import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import type { IMember } from '@/types/members.types';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import type { MyTeamAdminRequest } from '@/services/teams/team-admin-requests.service';

import { ACCESS_COPY } from './copy';

import s from './TeamEditAccess.module.scss';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  teamName: string;
  mine: MyTeamAdminRequest | null;
  /** For the photos: the API gives only the names of the reviewers. */
  members: IMember[];
  isSending: boolean;
  onRequest: () => void;
}

const TITLE_ID = 'edit-access-title';

/** What a member without edit rights gets when they press an edit control of their team (LAB-3817). */
export function EditAccessModal({ isOpen, onClose, teamName, mine, members, isSending, onRequest }: Props) {
  const isRequested = mine?.reason === 'ALREADY_ASKED';
  const reviewers = (mine?.reviewers ?? []).filter(({ name }) => name?.trim());

  return (
    <Modal isOpen={isOpen} onClose={onClose} lockScroll inertBackground ariaLabelledBy={TITLE_ID}>
      {mine && (
        <div className={s.modal}>
          <div className={s.header}>
            <h2 id={TITLE_ID} className={s.title}>
              {isRequested ? ACCESS_COPY.requestedTitle : ACCESS_COPY.cannotEditTitle(teamName)}
            </h2>
            <button type="button" className={s.closeButton} onClick={onClose} aria-label="Close">
              <CloseIcon />
            </button>
          </div>

          <div className={s.body}>
            <p className={s.text}>{ACCESS_COPY.whoEdits}</p>
            {reviewers.length > 0 && (
              <div>
                <h3 className={s.label}>{ACCESS_COPY.whoReviews}</h3>
                <ul className={s.reviewers}>
                  {reviewers.map(({ uid, name, role }) => (
                    <li key={uid} className={s.reviewer}>
                      <SmallPhoto
                        size={32}
                        className={s.photo}
                        src={members.find((member) => member.id === uid)?.profile || getDefaultAvatar(name!)}
                        alt=""
                        width={32}
                        height={32}
                      />
                      <span className={s.reviewerName}>{name}</span>
                      <Badge>{role === 'admin' ? 'Team Admin' : 'Team Lead'}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className={s.text} aria-live="polite">
              {mine.reviewedBy === 'DIRECTORY_ADMINS' && `${ACCESS_COPY.noReviewers} `}
              {isRequested && ACCESS_COPY.waiting(mine)}
              {mine.reason === 'TOO_SOON' && ACCESS_COPY.tooSoon(mine.nextRequestAt)}
              {mine.reason === null && ACCESS_COPY.needsApproval(mine)}
            </p>
          </div>

          <div className={s.footer}>
            {mine.canRequest ? (
              <>
                <Button style="border" variant="neutral" onClick={onClose}>
                  Cancel
                </Button>
                <Button onClick={onRequest} disabled={isSending}>
                  {isSending ? ACCESS_COPY.asking : ACCESS_COPY.ask}
                </Button>
              </>
            ) : (
              <Button style="border" variant="neutral" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

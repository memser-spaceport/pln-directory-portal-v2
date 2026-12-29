'use client';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import m from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';

import { approverLine } from './access';
import s from './TeamAdminRequest.module.scss';

export interface TeamEditor {
  id: string;
  name: string;
}

/**
 * What a team member without edit rights gets when they press any Edit on their
 * team's page (standup 2026-12-28). It answers the two questions the press
 * raises: who can edit this, and who has to say yes. No field to fill in.
 */
export function EditAccessModal({
  isOpen,
  onClose,
  teamName,
  editors,
  pending,
  onRequest,
}: {
  isOpen: boolean;
  onClose: () => void;
  teamName: string;
  editors: TeamEditor[];
  /** The request is already waiting. */
  pending: boolean;
  onRequest: () => void;
}) {
  const teamHasAdmin = editors.length > 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} lockScroll inertBackground ariaLabelledBy="edit-access-title">
      <div className={`${m.root} ${s.accessModal}`}>
        <div className={m.header}>
          <h2 id="edit-access-title" className={m.title}>
            {pending ? 'Edit access requested' : `You can’t edit ${teamName} yet`}
          </h2>
          <button type="button" className={m.closeButton} onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className={s.accessBody}>
          {editors.length > 0 ? (
            <div>
              <h3 className={s.accessLabel}>Who can edit</h3>
              <ul className={s.editors}>
                {editors.map((e) => (
                  <li key={e.id} className={s.editor}>
                    <img className={s.editorPhoto} src={getDefaultAvatar(e.name)} alt="" width={32} height={32} />
                    <span className={s.editorName}>{e.name}</span>
                    <Badge>Team admin</Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className={s.accessText}>This team has no admin yet.</p>
          )}
          <p className={s.accessText}>{approverLine(teamHasAdmin, pending)}</p>
        </div>

        <div className={s.accessFooter}>
          {pending ? (
            <Button style="border" variant="neutral" onClick={onClose}>
              Close
            </Button>
          ) : (
            <>
              <Button style="border" variant="neutral" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={onRequest}>Request edit access</Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

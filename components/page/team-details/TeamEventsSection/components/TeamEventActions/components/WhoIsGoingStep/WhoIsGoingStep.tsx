'use client';

import { useId } from 'react';

import type { UpcomingEvent } from '@/services/events/hooks/useUpcomingEvents';
import { CloseIcon } from '@/components/core/UpdatesPanel/IrlGatheringModal/icons';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';

import { LOAD_ERROR_TEXT, LOADING_TEXT, SAVE_ERROR_TEXT } from './constants';
import { useWhoIsGoing } from './useWhoIsGoing';
import { StepFooter } from './components/StepFooter';
import { EventSummary } from './components/EventSummary';
import { MemberChecklist } from './components/MemberChecklist';
import s from './WhoIsGoingStep.module.scss';

interface Props {
  isOpen: boolean;
  teamUid: string;
  teamName: string;
  event: UpcomingEvent;
  viewerUid?: string;
  onBack: () => void;
  onClose: () => void;
  onSaved: () => void;
}

export function WhoIsGoingStep(props: Props) {
  const { isOpen, teamUid, teamName, event, viewerUid, onBack, onClose, onSaved } = props;

  const titleId = useId();
  const going = useWhoIsGoing({ teamUid, eventUid: event.uid, eventName: event.name, isOpen, onSaved });
  const loadStatus = going.isLoading ? LOADING_TEXT : going.isLoadError ? LOAD_ERROR_TEXT : null;

  return (
    <div className={m.modal} role="dialog" aria-labelledby={titleId}>
      <div className={m.header}>
        <div className={m.headerContent}>
          <div className={m.headerText}>
            <h2 id={titleId} className={m.title}>
              Who from {teamName} is going?
            </h2>
          </div>
        </div>
        <button className={m.closeButton} onClick={onClose} aria-label="Close" type="button" disabled={going.isSaving}>
          <CloseIcon />
        </button>
      </div>

      <div className={s.stepBody}>
        <EventSummary event={event} />
        {loadStatus && <p className={s.status}>{loadStatus}</p>}
        {!loadStatus && (
          <MemberChecklist
            teamName={teamName}
            members={going.members}
            checked={going.checked}
            lockedUids={going.lockedUids}
            viewerUid={viewerUid}
            disabled={going.isSaving}
            onToggle={going.toggle}
          />
        )}
      </div>

      {going.saveFailed && (
        <p className={s.saveError} role="alert">
          {SAVE_ERROR_TEXT}
        </p>
      )}

      <StepFooter isSaving={going.isSaving} canSave={going.isChanged} onBack={onBack} onSave={going.save} />
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';

import { EVENTS_SUBMIT_PATH, EVENTS_SUBMIT_TEAM_PARAM } from '@/utils/events-submit';
import { Modal } from '@/components/common/Modal/Modal';
import { HeaderActionBtn } from '@/components/common/profile/DetailsSection';
import { AddEventPickerPanel } from '@/components/page/events/AddEventPickerPanel';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';

import { useAttendanceFlow } from './useAttendanceFlow';
import { WhoIsGoingStep } from './components/WhoIsGoingStep';
import s from './TeamEventActions.module.scss';

interface Props {
  teamUid: string;
  teamName: string;
  viewerUid?: string;
  /** The team's upcoming events, left out of the picker. */
  excludeUids: ReadonlySet<string>;
  canSubmit: boolean;
}

export function TeamEventActions(props: Props) {
  const { teamUid, teamName, viewerUid, excludeUids, canSubmit } = props;

  const router = useRouter();
  const flow = useAttendanceFlow();
  const submitEvent = () =>
    router.push(`${EVENTS_SUBMIT_PATH}?${EVENTS_SUBMIT_TEAM_PARAM}=${encodeURIComponent(teamUid)}`);

  return (
    <div className={s.headerActions}>
      {canSubmit && <HeaderActionBtn onClick={submitEvent}>Submit event</HeaderActionBtn>}
      <HeaderActionBtn onClick={flow.openPicker}>Add event</HeaderActionBtn>

      <Modal
        isOpen={flow.isOpen}
        onClose={flow.close}
        closeOnEscape={!flow.isSaving}
        closeOnBackdropClick={!flow.isSaving}
        overlayClassname={m.modalOverlay}
      >
        {flow.step === 'pick' && (
          <AddEventPickerPanel
            excludeUids={excludeUids}
            title={`Add an event ${teamName} is going to`}
            allAddedText={`${teamName} is already on every upcoming event we know of.`}
            onClose={flow.close}
            onPick={flow.pick}
          />
        )}
        {flow.step === 'who' && flow.event && (
          <WhoIsGoingStep
            key={flow.event.uid}
            isOpen={flow.isOpen}
            teamUid={teamUid}
            teamName={teamName}
            event={flow.event}
            viewerUid={viewerUid}
            onBack={flow.openPicker}
            onClose={flow.close}
            onSaved={flow.finish}
          />
        )}
      </Modal>
    </div>
  );
}

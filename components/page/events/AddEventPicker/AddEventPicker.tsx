'use client';

import { Modal } from '@/components/common/Modal/Modal';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';

import { AddEventPickerPanel, type AddEventPickerPanelProps } from '../AddEventPickerPanel';

interface Props extends AddEventPickerPanelProps {
  isOpen: boolean;
}

/** "Add an event you're going to" (LAB-3218) in its own dialog. Choosing a row hands its uid to the host. */
export function AddEventPicker(props: Props) {
  const { isOpen, onClose, ...panel } = props;

  return (
    <Modal isOpen={isOpen} onClose={onClose} overlayClassname={m.modalOverlay}>
      <AddEventPickerPanel {...panel} onClose={onClose} />
    </Modal>
  );
}

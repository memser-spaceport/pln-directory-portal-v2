'use client';

import { useEffect } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { EnvelopeIcon } from '@/components/icons/EnvelopeIcon';
import { FormTextArea } from '@/components/form/FormTextArea/FormTextArea';
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';
import { CANDIDATE_POOL_MESSAGE_MAX, type CandidatePoolItem } from '@/schema/candidate-pool';

import s from './ReachOutModal.module.scss';

export function ReachOutModal({
  candidate,
  pending,
  onClose,
  onSend,
}: {
  candidate: CandidatePoolItem | null;
  pending?: boolean;
  onClose: () => void;
  onSend: (candidate: CandidatePoolItem, message: string) => void;
}) {
  return (
    <Modal isOpen={!!candidate} onClose={onClose} closeOnBackdropClick={false} lockScroll>
      {candidate && (
        <ReachOutForm key={candidate.uid} candidate={candidate} pending={pending} onClose={onClose} onSend={onSend} />
      )}
    </Modal>
  );
}

function ReachOutForm({
  candidate,
  pending,
  onClose,
  onSend,
}: {
  candidate: CandidatePoolItem;
  pending?: boolean;
  onClose: () => void;
  onSend: (candidate: CandidatePoolItem, message: string) => void;
}) {
  const methods = useForm<{ message: string }>({ defaultValues: { message: '' } });
  const { handleSubmit, reset, control } = methods;
  const message = useWatch({ control, name: 'message' }) ?? '';
  const first = candidate.name.split(' ')[0];

  useEffect(() => () => reset(), [reset]);

  return (
    <div className={clsx(rc.modal, s.card)}>
      <button type="button" className={rc.closeButton} onClick={onClose} aria-label="Close">
        <CloseIcon />
      </button>
      <div className={s.header}>
        <div className={clsx(rc.iconWrapper, s.icon)}>
          <EnvelopeIcon size={32} />
        </div>
        <div className={s.headerText}>
          <h2 className={clsx(rc.title, s.left)}>Reach out to {candidate.name}</h2>
          <p className={clsx(rc.desc, s.left)}>
            {first} gets your message by email with a link to your profile, and replies to you directly.
          </p>
        </div>
      </div>
      <FormProvider {...methods}>
        <form className={clsx(rc.form, s.form)} onSubmit={handleSubmit((data) => onSend(candidate, data.message.trim()))}>
          <div className={s.fields}>
            <FormTextArea
              name="message"
              label="Message"
              placeholder={`What you’re hiring for and why you’d like to talk with ${first}`}
              isRequired
              rows={6}
              maxLength={CANDIDATE_POOL_MESSAGE_MAX}
              showCharCount
            />
          </div>
          <div className={rc.actions}>
            <Button type="button" style="border" variant="primary" className={s.action} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              style="fill"
              variant="primary"
              className={s.action}
              disabled={!message.trim() || pending}
            >
              Send
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  );
}

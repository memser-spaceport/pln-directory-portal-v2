'use client';

import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { IMember } from '@/types/members.types';

import { CloseIcon } from '@/components/icons';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { FormTextArea } from '@/components/form/FormTextArea';

import { getFirstName } from '../../utils/getFirstName';

import { useSendTimeRequest } from './useSendTimeRequest';

import s from './RequestTimeModal.module.scss';

interface Props {
  member: IMember;
  onSent: () => void;
  onClose: () => void;
}

export function RequestTimeModal(props: Props) {
  const { member, onSent, onClose } = props;
  const methods = useForm<{ message: string }>({ defaultValues: { message: '' } });
  const message = useWatch({ control: methods.control, name: 'message' });
  const { send, isPending } = useSendTimeRequest({ member, onSent });
  const firstName = getFirstName(member.name);
  const canSend = message.trim().length > 0 && !isPending;

  return (
    <Modal
      isOpen
      onClose={onClose}
      closeOnBackdropClick={false}
      closeOnEscape={!isPending}
      lockScroll
      inertBackground
      ariaLabelledBy="request-time-title"
      className={s.shell}
    >
      <div className={s.card}>
        <button type="button" className={s.close} onClick={onClose} disabled={isPending} aria-label="Close">
          <CloseIcon />
        </button>
        <h2 id="request-time-title" className={s.title}>
          Request time with {member.name}
        </h2>
        <p className={s.description}>
          {firstName} hasn&apos;t set up office hours. We&apos;ll email {firstName} your note with a link to your
          profile, and {firstName} gets back to you directly. Nothing is booked until then.
        </p>
        <FormProvider {...methods}>
          <form className={s.form} onSubmit={methods.handleSubmit((data) => send(data.message.trim()))}>
            <FormTextArea
              name="message"
              label="What would you like to talk about?"
              placeholder={`The topic, why ${firstName}, and roughly when suits you`}
              isRequired
              rows={6}
              maxLength={1000}
              showCharCount
            />
            <div className={s.actions}>
              <Button style="border" variant="primary" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" style="fill" variant="primary" disabled={!canSend}>
                Send request
              </Button>
            </div>
          </form>
        </FormProvider>
      </div>
    </Modal>
  );
}

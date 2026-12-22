'use client';

import { useEffect } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { FormTextArea } from '@/components/form/FormTextArea/FormTextArea';

// Demo Day's "Make an intro" card, through the intro modal's row masthead: the
// same chrome every "write a short note to a person" dialog here wears.
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';
import { EnvelopeGlyph } from '../intro-shared/EnvelopeGlyph';
import ri from '../intro-shared/RequestIntroModal.module.scss';

import type { PoolCandidate } from './candidatePool';

const MESSAGE_MAX = 1000;

/**
 * **Reach out** — one short message to a candidate, then Send and a toast
 * (standup 2026-12-14: "intro-style; no bigger workflow"). No stages, no
 * templates, no role picker: the message is the whole ask. The candidate gets
 * it by email with the sender's profile, which the description says because
 * the form cannot show it.
 */
export function ReachOutModal({
  candidate,
  initialMessage = '',
  onClose,
  onSend,
}: {
  candidate: PoolCandidate | null;
  /** The agent's draft ("Use in Reach out"), filled in for the lead to edit. Nothing sends until Send. */
  initialMessage?: string;
  onClose: () => void;
  onSend: (candidate: PoolCandidate, message: string) => void;
}) {
  return (
    <Modal isOpen={!!candidate} onClose={onClose} closeOnBackdropClick={false} lockScroll>
      {candidate && (
        <ReachOutForm
          key={`${candidate.id}-${initialMessage}`}
          candidate={candidate}
          initialMessage={initialMessage}
          onClose={onClose}
          onSend={onSend}
        />
      )}
    </Modal>
  );
}

function ReachOutForm({
  candidate,
  initialMessage,
  onClose,
  onSend,
}: {
  candidate: PoolCandidate;
  initialMessage: string;
  onClose: () => void;
  onSend: (candidate: PoolCandidate, message: string) => void;
}) {
  const methods = useForm<{ message: string }>({ defaultValues: { message: initialMessage } });
  const { handleSubmit, reset, control } = methods;
  const message = useWatch({ control, name: 'message' }) ?? '';
  const first = candidate.name.split(' ')[0];

  useEffect(() => () => reset(), [reset]);

  return (
    <div className={clsx(rc.modal, ri.card)}>
      <button type="button" className={rc.closeButton} onClick={onClose} aria-label="Close">
        <CloseIcon />
      </button>

      <div className={ri.header}>
        <div className={clsx(rc.iconWrapper, ri.icon)}>
          <EnvelopeGlyph size={32} />
        </div>
        <div className={ri.headerText}>
          <h2 className={clsx(rc.title, ri.left)}>Reach out to {candidate.name}</h2>
          <p className={clsx(rc.desc, ri.left)}>
            {first} gets your message by email with a link to your profile, and replies to you directly.
          </p>
        </div>
      </div>

      <FormProvider {...methods}>
        <form
          className={clsx(rc.form, ri.form)}
          onSubmit={handleSubmit((data) => onSend(candidate, data.message.trim()))}
        >
          <div className={ri.fields}>
            <FormTextArea
              name="message"
              label="Message"
              placeholder={`What you’re hiring for and why you’d like to talk with ${first}`}
              isRequired
              rows={6}
              maxLength={MESSAGE_MAX}
              showCharCount
            />
          </div>
          <div className={rc.actions}>
            <Button style="border" variant="primary" className={ri.action} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" style="fill" variant="primary" className={ri.action} disabled={!message.trim()}>
              Send
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  );
}

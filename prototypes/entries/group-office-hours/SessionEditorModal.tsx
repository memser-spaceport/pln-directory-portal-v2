'use client';

import { useEffect, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { CloseIcon } from '@/components/icons';
import { FormField } from '@/components/form/FormField';
import { FormSelect } from '@/components/form/FormSelect';
import { FormTextArea } from '@/components/form/FormTextArea/FormTextArea';
import ConfirmDialog from '@/components/core/ConfirmDialog/ConfirmDialog';
import m from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';

import {
  DATE_OPTIONS,
  LENGTH_OPTIONS,
  PLATFORM_OPTIONS,
  REPEAT_OPTIONS,
  TIME_OPTIONS,
  TIME_ZONE,
  type GroupSession,
  type Option,
  type SessionPlatform,
  type SessionRepeat,
} from './mocks';
import s from './GroupOfficeHours.module.scss';

type FormValues = {
  topic: string;
  platform: Option | null;
  link: string;
  date: Option | null;
  time: Option | null;
  length: Option | null;
  repeats: Option | null;
  description: string;
};

const find = (options: Option[], value: string) => options.find((o) => o.value === value) ?? null;

function toForm(session: GroupSession | null): FormValues {
  return {
    topic: session?.topic ?? '',
    platform: find(PLATFORM_OPTIONS, session?.platform ?? 'zoom'),
    link: session?.link ?? '',
    date: session ? find(DATE_OPTIONS, session.date) : null,
    time: find(TIME_OPTIONS, session?.time ?? '17:00'),
    length: find(LENGTH_OPTIONS, String(session?.minutes ?? 60)),
    repeats: find(REPEAT_OPTIONS, session?.repeats ?? 'none'),
    description: session?.description ?? '',
  };
}

/**
 * Add or edit one group session. The gantry/deals "standard modal" shell
 * (Modal + SubmitDealModal's chrome) with production's form fields.
 *
 * Required: topic, where, link, date, start. Length defaults to 60 min,
 * Repeats to "Does not repeat", the note is optional. Times are the host's
 * time zone; visitors see them labelled with it.
 */
export function SessionEditorModal({
  open,
  session,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  /** null: a new session. */
  session: GroupSession | null;
  onClose: () => void;
  onSave: (session: GroupSession) => void;
  onDelete: (id: string) => void;
}) {
  const methods = useForm<FormValues>({ defaultValues: toForm(session), mode: 'onChange' });
  const { reset, control, handleSubmit } = methods;
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) reset(toForm(session));
  }, [open, session, reset]);

  const values = useWatch({ control });
  const complete = Boolean(
    values.topic?.trim() && values.platform && values.link?.trim() && values.date && values.time,
  );

  const submit = handleSubmit((v) => {
    onSave({
      id: session?.id ?? `s${Date.now()}`,
      topic: v.topic.trim(),
      platform: v.platform!.value as SessionPlatform,
      link: v.link.trim(),
      date: v.date!.value,
      time: v.time!.value,
      minutes: Number(v.length?.value ?? 60),
      repeats: (v.repeats?.value ?? 'none') as SessionRepeat,
      description: v.description.trim() || undefined,
    });
  });

  const portal = typeof document !== 'undefined' ? document.body : null;

  return (
    <>
      <Modal isOpen={open} onClose={onClose} closeOnBackdropClick={false}>
        <div className={m.root}>
          <div className={m.header}>
            <div className={m.headerText}>
              <h2 className={m.title}>{session ? 'Edit session' : 'Add a group session'}</h2>
              <p className={m.subtitle}>A talk you host on Zoom, X Spaces or another call. It shows on your profile.</p>
            </div>
            <button type="button" className={m.closeButton} onClick={onClose} aria-label="Close">
              <CloseIcon width={20} height={20} color="#0a0c11" />
            </button>
          </div>

          <div className={m.content}>
            <FormProvider {...methods}>
              <form className={m.form} onSubmit={submit} noValidate>
                <FormField name="topic" label="Topic" placeholder="e.g. Token design for early-stage teams" isRequired />
                <div className={s.fieldPair}>
                  <FormSelect
                    name="platform"
                    label="Where"
                    placeholder="Select"
                    options={PLATFORM_OPTIONS}
                    isRequired
                    menuPortalTarget={portal}
                  />
                  <FormField name="link" label="Link" placeholder="https://zoom.us/j/…" isRequired />
                </div>
                <div className={s.fieldPair}>
                  <FormSelect
                    name="date"
                    label="Date"
                    placeholder="Select a date"
                    options={DATE_OPTIONS}
                    isRequired
                    menuPortalTarget={portal}
                  />
                  <FormSelect
                    name="time"
                    label={`Start (${TIME_ZONE})`}
                    placeholder="Select"
                    options={TIME_OPTIONS}
                    isRequired
                    menuPortalTarget={portal}
                  />
                </div>
                <div className={s.fieldPair}>
                  <FormSelect
                    name="length"
                    label="Length"
                    placeholder="Select"
                    options={LENGTH_OPTIONS}
                    menuPortalTarget={portal}
                  />
                  <FormSelect
                    name="repeats"
                    label="Repeats"
                    placeholder="Select"
                    options={REPEAT_OPTIONS}
                    menuPortalTarget={portal}
                  />
                </div>
                <FormTextArea
                  name="description"
                  label="What it's about"
                  placeholder="One or two lines on who it's for and what to bring"
                  rows={3}
                  maxLength={280}
                  isOptional
                />
              </form>
            </FormProvider>
          </div>

          <div className={m.footer}>
            {session ? (
              <Button style="link" variant="error" size="s" onClick={() => setConfirmDelete(true)}>
                Delete session
              </Button>
            ) : (
              <span />
            )}
            <div className={m.footerActions}>
              <Button style="border" variant="neutral" size="m" onClick={onClose}>
                Cancel
              </Button>
              <Button style="fill" variant="primary" size="m" disabled={!complete} onClick={() => submit()}>
                {session ? 'Save' : 'Add session'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
      <ConfirmDialog
        isOpen={confirmDelete}
        title="Delete this session?"
        desc={
          session?.repeats && session.repeats !== 'none'
            ? 'Every future session in this series comes off your profile.'
            : 'It comes off your profile.'
        }
        confirmTitle="Delete"
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (session) onDelete(session.id);
        }}
      />
    </>
  );
}

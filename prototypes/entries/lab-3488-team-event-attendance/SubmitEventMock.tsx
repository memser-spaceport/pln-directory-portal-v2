'use client';

import { useId, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Modal as PlainModal } from '@/components/common/Modal/Modal';
import { toast } from '@/components/core/ToastContainer';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';
import { FormField } from '@/components/form/FormField';
import { EventFormProvider } from '@/components/page/events/event-form/EventFormContext';
import f from '@/components/page/events/event-form/EventForm.module.scss';
import { FieldError } from '@/components/page/events/event-form/FieldError';
import c from '@/components/page/events/event-form/HostSection.module.scss';
import { ProfileSection } from '@/components/page/events/event-form/ProfileSection';
import cd from '@/components/page/events/event-submit/ConfirmDialog.module.scss';
import page from '@/components/page/events/event-submit/SubmitEventPage.module.scss';
import { defaultEventFormValues, EVENT_FORM_TEXT } from '@/services/events/event-form';
import type { EventFormValues } from '@/services/events/event-submission.types';

import { hostDefaults, personFor, type SubmitEntry, type Viewer } from './attendance';
import { MOCK_SUBMITTED_EVENT, MOCK_TEAM, MOCK_TEAM_MEMBERS } from './mocks';
import { WhoIsGoingStep } from './WhoIsGoingStep';
import s from './Lab3488.module.scss';

type FormValues = EventFormValues & { hostTeam: string };
type After = 'none' | 'team-step' | 'self-step' | 'landed';

/**
 * COPY-SIMPLIFY of production's `/events/submit` (components/page/events/event-submit/SubmitEventPage.tsx with
 * EventForm.tsx): same page chrome, "Back to team", the real ProfileSection, the action row and the signed-out
 * "Sign in to submit an event." block (LAB-3512 R2: unchanged). Access, Registration, Format, Dates, Description and
 * Tags are unchanged and left out; a review note stands in for them.
 *
 * Changed for LAB-3512:
 * - R1: signed in, the Host row starts with the member's name and email, and a proposed third value, Host team,
 *   with a visible label. Host team is the member's own affiliation, not the team page the form was opened from.
 *   All three stay editable. The form and the API have no team field today: the field is for design review.
 * - R3/R4: after a successful Submit Event (not Save as draft), one step offers attendance. From a team profile it
 *   is "Who from <team> is going?" with the submitter pre-checked; from the member's own profile it is "Are you
 *   going to <event>?". Skip and Not now change nothing. Then the member lands on the edit page, as today.
 */
export function SubmitEventMock({
  viewer,
  entry,
  onSave,
  onRestart,
}: {
  viewer: Viewer;
  entry: SubmitEntry;
  /** Resolves on success; rejects on a failed save. */
  onSave: (eventUid: string, nextGoing: string[]) => Promise<void>;
  onRestart: () => void;
}) {
  const defaults = hostDefaults(viewer);
  const person = personFor(viewer);
  const methods = useForm<FormValues>({
    defaultValues: {
      ...defaultEventFormValues('Europe/Berlin'),
      name: MOCK_SUBMITTED_EVENT.name,
      hostName: defaults?.hostName ?? '',
      hostEmail: defaults?.hostEmail ?? '',
      hostTeam: defaults?.hostTeam ?? '',
    },
  });
  const [after, setAfter] = useState<After>('none');
  const [busy, setBusy] = useState(false);
  const selfTitleId = useId();

  const submittedEvent = { ...MOCK_SUBMITTED_EVENT, name: methods.watch('name') || MOCK_SUBMITTED_EVENT.name };

  const send = async (mode: 'submit' | 'draft') => {
    const values = methods.getValues();
    if (mode === 'submit' && !values.hostName.trim()) {
      methods.setError('hostName', { message: EVENT_FORM_TEXT.hostRequired });
      return;
    }
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    setBusy(false);
    if (mode === 'draft') {
      // LAB-3512 R4: a draft never offers attendance.
      toast.success(EVENT_FORM_TEXT.draftCreated);
      setAfter('landed');
      return;
    }
    toast.success(EVENT_FORM_TEXT.created);
    setAfter(entry === 'team' ? 'team-step' : 'self-step');
  };

  const addSelf = async () => {
    if (!person) return;
    setBusy(true);
    try {
      await onSave(submittedEvent.uid, [person.uid]);
      toast.success(`Added ${submittedEvent.name} to your profile.`);
      setAfter('landed');
    } catch {
      toast.error(`We couldn't add ${submittedEvent.name} to your profile. Try again.`);
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <header className={page.header}>
      <a href="#" className={page.back} onClick={(event) => event.preventDefault()}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path
            d="M10 3L5 8l5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {entry === 'team' ? 'Back to team' : 'Back to events'}
      </a>
      <h1 className={page.title}>Submit Event</h1>
    </header>
  );

  if (!defaults) {
    return (
      <div className={page.page}>
        {header}
        <div className={page.signIn}>
          <p className={page.signInText}>Sign in to submit an event.</p>
          <Button type="button" variant="primary" size="s">
            Sign in
          </Button>
        </div>
      </div>
    );
  }

  if (after === 'landed') {
    return (
      <div className={page.page}>
        <p className={s.reviewNote}>
          Prototype: the member lands on the event&apos;s edit page, as today. Nothing else changes.
        </p>
        <div>
          <Button type="button" style="border" variant="neutral" size="s" onClick={onRestart}>
            Start over
          </Button>
        </div>
      </div>
    );
  }

  const errors = methods.formState.errors;

  return (
    <div className={page.page}>
      {header}
      <FormProvider {...methods}>
        <EventFormProvider value={{ variant: 'submit', busy }}>
          <form className={f.form} noValidate onSubmit={(event) => event.preventDefault()}>
            <ProfileSection />
            <p className={s.reviewNote}>
              Prototype: Access, Registration, Format, Dates, Description and Tags are unchanged and left out here.
            </p>

            <section className={f.section} data-section="host">
              <div className={c.header}>
                <h2 className={`${f.sectionTitle} ${f.required}`}>Host (1)</h2>
                <button type="button" className={f.textButton} disabled={busy}>
                  Add Co-Host
                </button>
              </div>
              <div className={c.line} data-row="host">
                <div className={f.row}>
                  <FormField
                    name="hostName"
                    placeholder="Enter Host Name"
                    aria-label="Host name"
                    disabled={busy}
                    rules={{ onChange: () => methods.clearErrors('hostName') }}
                  />
                  <FormField
                    name="hostEmail"
                    placeholder="Enter Host Email"
                    aria-label="Host email"
                    inputMode="email"
                    disabled={busy}
                  />
                </div>
              </div>
              {/* Proposed: a third host value on its own line, so co-host rows keep their two columns. It has a visible
                  label: a prefilled team name alone does not say what it is. */}
              <div className={c.line} data-row="host-team">
                <div className={f.row}>
                  <div className={s.proposedField}>
                    <FormField name="hostTeam" label="Host team" placeholder="Enter Host Team" disabled={busy} />
                  </div>
                  <span className={s.rowSpacer} aria-hidden />
                </div>
              </div>
              <span className={s.protoTag}>Proposed field: Host team</span>
              {errors.hostName?.message && <FieldError message={String(errors.hostName.message)} />}
            </section>

            <div className={f.actions}>
              <Button type="button" style="link" variant="neutral" size="s" disabled={busy}>
                Clear form
              </Button>
              <Button type="button" style="border" variant="neutral" size="s" disabled={busy}>
                Preview
              </Button>
              <Button
                type="button"
                style="border"
                variant="primary"
                size="s"
                disabled={busy}
                onClick={() => send('draft')}
              >
                Save as draft
              </Button>
              <Button type="button" variant="primary" size="s" disabled={busy} onClick={() => send('submit')}>
                Submit Event
              </Button>
            </div>
          </form>
        </EventFormProvider>
      </FormProvider>

      <PlainModal isOpen={after === 'team-step'} onClose={() => setAfter('landed')} overlayClassname={m.modalOverlay}>
        {after === 'team-step' && person && (
          <WhoIsGoingStep
            teamName={MOCK_TEAM.name}
            event={submittedEvent}
            members={MOCK_TEAM_MEMBERS}
            going={[]}
            suggested={MOCK_TEAM_MEMBERS.some((member) => member.uid === person.uid) ? [person.uid] : []}
            viewerUid={person.uid}
            secondaryLabel="Skip"
            primaryLabel="Add to event"
            onSecondary={() => setAfter('landed')}
            onClose={() => setAfter('landed')}
            onSave={async (next) => {
              await onSave(submittedEvent.uid, next);
              toast.success(
                `Added ${next.length === 1 ? '1 person' : `${next.length} people`} to ${submittedEvent.name}.`,
              );
              setAfter('landed');
            }}
          />
        )}
      </PlainModal>

      {/* COPY of production's submit ConfirmDialog (event-submit/ConfirmDialog.tsx), with "Not now" for its fixed
          "Cancel": after a submit, "Cancel" would read as cancelling the event. */}
      <Modal
        isOpen={after === 'self-step'}
        onClose={busy ? undefined : () => setAfter('landed')}
        ariaLabelledBy={selfTitleId}
        lockScroll
        inertBackground
      >
        <div className={cd.dialog}>
          <h2 id={selfTitleId} className={cd.title}>
            Are you going to {submittedEvent.name}?
          </h2>
          <p className={cd.text}>We&apos;ll add it to the events on your profile.</p>
          <div className={`${cd.actions} ${s.dialogActions}`}>
            <Button
              type="button"
              style="border"
              variant="neutral"
              size="s"
              className={s.footerButton}
              disabled={busy}
              onClick={() => setAfter('landed')}
            >
              Not now
            </Button>
            <Button
              type="button"
              variant="primary"
              size="s"
              className={s.footerButton}
              disabled={busy}
              onClick={addSelf}
            >
              {busy ? 'Adding…' : "I'm going"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

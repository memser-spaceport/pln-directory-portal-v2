'use client';

import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/form/Input';
import { Checkbox } from '@/components/common/Checkbox';
import { CloseIcon } from '@/components/icons';
// The standard modal chrome (Gantry new item), which lives under deals.
import m from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';
import {
  FOCUS_AREAS,
  MOCK_LABOS_IDENTITY,
  MOCK_OPENALEX_WORKS,
  MOCK_PORTED,
  MOCK_TODAY,
  type FocusKey,
  type Researcher,
  type VisitorMode,
} from './mocks';
import { ResearcherCard } from './ResearcherCard';
// The product's shining primary, as on the landing's Add your research.
import glossy from '../follow-shared/FollowButton.module.scss';
import s from './ResearcherRegistry.module.scss';

type Props = {
  isOpen: boolean;
  visitor: VisitorMode;
  onClose: () => void;
  onCreate: (r: Researcher) => void;
  /** The gate's Sign in: the visitor becomes a LabOS member and the walkthrough starts. */
  onSignIn: () => void;
};

const STEPS = ['About you', 'Your research', 'Optional details'] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORCID_RE = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
/** The field stops at this length, so the count says so before it happens. */
const LINE_MAX = 120;

type Form = {
  name: string;
  email: string;
  line: string;
  focus: FocusKey | null;
  topics: string[];
  affiliation: string;
  workTitle: string;
  workUrl: string;
  orcid: string;
  /** OpenAlex works the member ticked as theirs. */
  openAlexIds: string[];
};

const EMPTY: Form = {
  name: '',
  email: '',
  line: '',
  focus: null,
  topics: [],
  affiliation: '',
  workTitle: '',
  workUrl: '',
  orcid: '',
  openAlexIds: [],
};

export const JoinWalkthrough = ({ isOpen, visitor, onClose, onCreate, onSignIn }: Props) => {
  /** V1 lists approved LabOS members only, so a visitor without an account meets a sign-in gate first. */
  const gated = visitor === 'new';
  /** A researcher-type LabOS profile is ported in and the member approves it. */
  const ported = visitor === 'ported';
  const reused = visitor !== 'new';
  const [requested, setRequested] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [tried, setTried] = useState(false);

  // Each open starts clean. A LabOS member starts with name, email and affiliation from the profile.
  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setTried(false);
    setRequested(false);
    setForm(
      reused
        ? {
            ...EMPTY,
            name: MOCK_LABOS_IDENTITY.name,
            email: MOCK_LABOS_IDENTITY.email,
            affiliation: MOCK_LABOS_IDENTITY.affiliation,
            ...(ported ? { line: MOCK_PORTED.line, focus: MOCK_PORTED.focus, topics: MOCK_PORTED.topics } : {}),
          }
        : EMPTY,
    );
  }, [isOpen, reused, ported]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const errors: Partial<Record<keyof Form, string>> = {};
  if (step === 0) {
    if (!form.name.trim()) errors.name = 'Enter your name.';
    if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  }
  if (step === 1) {
    if (!form.line.trim()) errors.line = 'Write one line about your current research.';
    if (!form.focus) errors.focus = 'Choose a focus area.';
    else if (form.topics.length === 0) errors.topics = 'Choose at least one topic.';
  }
  if (step === 2) {
    if (form.orcid.trim() && !ORCID_RE.test(form.orcid.trim())) errors.orcid = 'Use the format 0000-0000-0000-0000.';
    if (form.workUrl.trim() && !/^https?:\/\//.test(form.workUrl.trim())) errors.workUrl = 'Start the link with https://.';
  }
  const valid = Object.keys(errors).length === 0;
  const show = (k: keyof Form) => (tried ? errors[k] : undefined);

  // The profile as it stands: the walkthrough's preview and, on Create, the saved record.
  const draft: Researcher = {
    id: 'you-draft',
    isYou: true,
    name: form.name.trim(),
    role: 'Researcher',
    affiliation: form.affiliation.trim() || undefined,
    focus: form.focus ?? FOCUS_AREAS[0].key,
    topics: form.topics,
    current: { title: form.line.trim(), summary: '', since: MOCK_TODAY.slice(0, 7) },
    works: [
      ...MOCK_OPENALEX_WORKS.filter((w) => form.openAlexIds.includes(w.id)).map(({ id: _id, ...w }) => w),
      ...(form.workTitle.trim()
        ? [{ title: form.workTitle.trim(), kind: 'Paper' as const, year: Number(MOCK_TODAY.slice(0, 4)), coauthorIds: [] }]
        : []),
    ],
    collaborators: [],
    orcid: form.orcid.trim() || undefined,
    updatedAt: MOCK_TODAY,
  };

  const next = () => {
    setTried(true);
    if (!valid) return;
    setTried(false);
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    onCreate({ ...draft, id: `you-${Date.now()}` });
  };

  const area = FOCUS_AREAS.find((f) => f.key === form.focus);
  const title = ported ? 'Review your research profile' : 'Add your research';

  if (gated) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        overlayClassname={s.joinOverlay}
        ariaLabelledBy="join-title"
        lockScroll
        inertBackground
      >
        <div className={clsx(m.root, s.joinRoot)}>
          <div className={m.header}>
            <div className={m.headerText}>
              <h2 id="join-title" className={m.title}>
                {title}
              </h2>
            </div>
            <button type="button" className={m.closeButton} onClick={onClose} aria-label="Close">
              <CloseIcon />
            </button>
          </div>
          <div className={m.content}>
            <p className={s.gateText}>
              {requested
                ? 'Account requested. We’ll email you when the PL team approves it, and then you can add your research.'
                : 'The directory lists approved LabOS members. Sign in to add your research. New to LabOS? Sign up, and add it once the PL team approves your account.'}
            </p>
          </div>
          {/* Auth copy standard: a signed-out ask offers both doors, Sign up bordered, Sign in filled. */}
          <div className={clsx(m.footer, s.joinFooter)}>
            {requested ? (
              <Button style="border" variant="secondary" size="m" onClick={onClose}>
                Close
              </Button>
            ) : (
              <>
                <Button style="border" variant="secondary" size="m" onClick={() => setRequested(true)}>
                  Sign up
                </Button>
                <Button size="m" className={glossy.glossy} onClick={onSignIn}>
                  Sign in
                </Button>
              </>
            )}
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdropClick={false}
      overlayClassname={s.joinOverlay}
      ariaLabelledBy="join-title"
      lockScroll
      inertBackground
    >
      <div className={clsx(m.root, s.joinRoot)}>
        <div className={m.header}>
          <div className={m.headerText}>
            <h2 id="join-title" className={m.title}>
              {title}
            </h2>
            <p className={m.subtitle}>
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </p>
          </div>
          <button type="button" className={m.closeButton} onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <ol className={s.stepper} aria-label="Steps">
          {STEPS.map((label, i) => (
            <li
              key={label}
              className={clsx(s.stepItem, { [s.stepDone]: i < step, [s.stepActive]: i === step })}
              aria-current={i === step ? 'step' : undefined}
            >
              <span className={s.stepBar} aria-hidden />
              <span className={s.stepLabel}>{label}</span>
            </li>
          ))}
        </ol>

        <div className={m.content}>
          <div className={m.form}>
            {step === 0 && (
              <>
                {reused && (
                  <p className={s.reuseNote}>We used the name and email from your LabOS profile.</p>
                )}
                <Field label="Name" required error={show('name')} htmlFor="join-name">
                  <Input
                    id="join-name"
                    value={form.name}
                    onChange={(e) => set('name', e.target.value)}
                    placeholder="Your full name"
                    autoComplete="name"
                    readOnly={reused}
                    aria-invalid={!!show('name')}
                  />
                </Field>
                <Field label="Email" required error={show('email')} htmlFor="join-email">
                  <Input
                    id="join-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => set('email', e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    readOnly={reused}
                    aria-invalid={!!show('email')}
                  />
                </Field>
              </>
            )}

            {step === 1 && (
              <>
                {ported && (
                  <p className={s.reuseNote}>
                    We brought this over from your LabOS profile. Change anything that’s out of date.
                  </p>
                )}
                <Field
                  label="Current research"
                  required
                  error={show('line')}
                  htmlFor="join-line"
                  helper="One line. Other researchers see it first."
                  counter={`${form.line.length}/${LINE_MAX}`}
                >
                  <Input
                    id="join-line"
                    value={form.line}
                    maxLength={LINE_MAX}
                    onChange={(e) => set('line', e.target.value)}
                    placeholder="For example: Cheaper proofs for light clients"
                    aria-invalid={!!show('line')}
                  />
                </Field>
                <fieldset className={s.fieldset}>
                  <legend className={m.fieldLabel}>
                    Focus area <span className={m.required}>*</span>
                  </legend>
                  <div className={s.chips} role="radiogroup" aria-label="Focus area">
                    {FOCUS_AREAS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        role="radio"
                        aria-checked={form.focus === f.key}
                        className={clsx(s.chip, { [s.chipOn]: form.focus === f.key })}
                        onClick={() => setForm((x) => ({ ...x, focus: f.key, topics: [] }))}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {show('focus') && <p className={s.error}>{show('focus')}</p>}
                </fieldset>
                {area && (
                  <fieldset className={s.fieldset}>
                    <legend className={m.fieldLabel}>
                      Topic <span className={m.required}>*</span>
                    </legend>
                    <div className={s.chips}>
                      {area.topics.map((t) => {
                        const on = form.topics.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            aria-pressed={on}
                            className={clsx(s.chip, { [s.chipOn]: on })}
                            onClick={() => set('topics', on ? form.topics.filter((x) => x !== t) : [...form.topics, t])}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                    {show('topics') && <p className={s.error}>{show('topics')}</p>}
                  </fieldset>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <Field label="Affiliation" htmlFor="join-aff" helper={reused ? 'From your LabOS profile.' : undefined}>
                  <Input
                    id="join-aff"
                    value={form.affiliation}
                    onChange={(e) => set('affiliation', e.target.value)}
                    placeholder="Lab, team or university"
                    autoComplete="organization"
                  />
                </Field>
                {/* OpenAlex is the V1 source for public work. It matches on name, so the member ticks their own. */}
                <fieldset className={s.fieldset}>
                  <legend className={m.fieldLabel}>
                    Public work on OpenAlex <span className={s.optional}>(optional)</span>
                  </legend>
                  <p className={m.helperText}>Found by your name. Tick the ones that are yours.</p>
                  <ul className={s.oaList}>
                    {MOCK_OPENALEX_WORKS.map((w) => {
                      const on = form.openAlexIds.includes(w.id);
                      return (
                        <li key={w.id}>
                          <label className={s.oaRow}>
                            <Checkbox
                              checked={on}
                              onChange={() =>
                                set('openAlexIds', on ? form.openAlexIds.filter((x) => x !== w.id) : [...form.openAlexIds, w.id])
                              }
                            />
                            <span className={s.oaText}>
                              <span className={s.oaTitle}>{w.title}</span>
                              <span className={s.oaMeta}>{[w.kind, w.year, w.venue].filter(Boolean).join(' · ')}</span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
                <Field label="Other public work" htmlFor="join-work">
                  <Input
                    id="join-work"
                    value={form.workTitle}
                    onChange={(e) => set('workTitle', e.target.value)}
                    placeholder="Title of a paper, preprint, code or dataset"
                  />
                </Field>
                <Field label="Link to the work" htmlFor="join-url" error={show('workUrl')}>
                  <Input
                    id="join-url"
                    type="url"
                    value={form.workUrl}
                    onChange={(e) => set('workUrl', e.target.value)}
                    placeholder="https://"
                    aria-invalid={!!show('workUrl')}
                  />
                </Field>
                <Field label="ORCID iD" htmlFor="join-orcid" error={show('orcid')}>
                  <Input
                    id="join-orcid"
                    value={form.orcid}
                    onChange={(e) => set('orcid', e.target.value)}
                    placeholder="0000-0000-0000-0000"
                    inputMode="numeric"
                    aria-invalid={!!show('orcid')}
                  />
                </Field>
              </>
            )}

            {/* Steps 2 and 3 fill in what the directory card shows, so they show the card. */}
            {step > 0 && (
              <section className={s.preview} aria-label="Preview of your card">
                <p className={s.previewTitle}>Your card in the directory</p>
                <ResearcherCard researcher={draft} linePlaceholder="Your current research" />
              </section>
            )}
          </div>
        </div>

        <div className={clsx(m.footer, s.joinFooter)}>
          {step > 0 ? (
            <Button style="border" variant="secondary" size="m" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : (
            <Button style="border" variant="secondary" size="m" onClick={onClose}>
              Cancel
            </Button>
          )}
          <Button size="m" className={glossy.glossy} onClick={next}>
            {step < STEPS.length - 1 ? 'Continue' : ported ? 'Approve profile' : 'Create profile'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

type FieldProps = {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  helper?: string;
  /** Right-aligned on the helper's line, e.g. "18/120". */
  counter?: string;
  children: React.ReactNode;
};

const Field = ({ label, htmlFor, required, error, helper, counter, children }: FieldProps) => (
  <div className={m.fieldGroup}>
    <label className={m.fieldLabel} htmlFor={htmlFor}>
      {label} {required ? <span className={m.required}>*</span> : <span className={s.optional}>(optional)</span>}
    </label>
    {children}
    {(error || helper || counter) && (
      <div className={s.fieldFoot}>
        {error ? (
          <p className={s.error} role="alert">
            {error}
          </p>
        ) : (
          helper && <p className={m.helperText}>{helper}</p>
        )}
        {counter && (
          <span className={s.counter} aria-hidden>
            {counter}
          </span>
        )}
      </div>
    )}
  </div>
);

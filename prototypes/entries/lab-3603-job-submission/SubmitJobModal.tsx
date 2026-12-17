'use client';

import { useEffect, useMemo, useState } from 'react';
import { FormProvider, useForm, type Resolver } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { FormField } from '@/components/form/FormField';
import { FormSelect } from '@/components/form/FormSelect';
import { FormEditor } from '@/components/form/FormEditor/FormEditor';
import type { Option } from '@/components/form/FormSelect/types';

/* The standard modal chrome that lab-2427's SubmitRoleModal wears. */
import dealModalStyles from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';

import { CATEGORIES, SENIORITY, WORK_MODES, type MockTeam } from './mocks';
import s from './Lab3603.module.scss';

/*
 * Copy-simplify of lab-2427's SubmitRoleModal. Deltas, all for LAB-3603:
 * - R3: only Team, Role title, Category and Description are required.
 * - R4: Seniority, Work mode, Location and the external link are optional.
 *   Location is a plain text field here (the production tag input sends tracking events).
 * - R2: on the Job Board the Team field starts on the eligible primary team and stays editable.
 *   On a team page the team is fixed: no Team field, "Posted as <team>".
 * - R3: Submit for review stays enabled. A press with a missing field shows each field error.
 *   (lab-2427 disables the button until the form is valid. Review question in the PR.)
 * - No store, no services, no toast: the parent receives the mock submission.
 */

export interface SubmitValues {
  teamUid: string;
  title: string;
  category: string;
  seniority?: string;
  workMode?: string;
  location?: string;
  applyUrl?: string;
  description: string;
}

interface FormValues {
  team: Option | null;
  roleTitle: string;
  roleCategory: Option | null;
  seniority: Option | null;
  workMode: Option | null;
  location: string;
  description: string;
  applyUrl: string;
}

const TITLE_MAX = 100;

/* Same check as gantry's hasRichTextContent, inlined so the entry imports no services. */
const hasRichTextContent = (html: string | undefined | null) =>
  !!html &&
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim().length > 0;

const toOptions = (values: string[]): Option[] => values.map((value) => ({ label: value, value }));

const withHttpProtocol = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const requiredOption = () =>
  yup
    .mixed<Option>()
    .nullable()
    .test('picked', 'Required', (value) => Boolean(value && value.value));

const schemaFor = (askTeam: boolean) =>
  yup.object({
    team: askTeam ? requiredOption() : yup.mixed<Option>().nullable(),
    roleTitle: yup.string().trim().required('Required').max(TITLE_MAX, `Max. ${TITLE_MAX} characters.`),
    roleCategory: requiredOption(),
    seniority: yup.mixed<Option>().nullable(),
    workMode: yup.mixed<Option>().nullable(),
    location: yup.string().max(200, 'Max. 200 characters.'),
    description: yup.string().test('not-empty-html', 'Required', (value) => hasRichTextContent(value)),
    applyUrl: yup
      .string()
      .transform((value) => withHttpProtocol(value ?? ''))
      .test('http-url', 'Enter an http or https link.', (value) => {
        if (!value) return true;
        try {
          const url = new URL(value);
          return url.protocol === 'http:' || url.protocol === 'https:';
        } catch {
          return false;
        }
      }),
  });

interface SubmitJobModalProps {
  open: boolean;
  /** Teams this viewer can submit for. */
  teams: MockTeam[];
  /** Team page: the team is fixed. */
  fixedTeam: MockTeam | null;
  /** Job Board: the preselected team (R2), or null when none applies. */
  defaultTeamUid: string | null;
  /** Directory Admin on the Job Board: always asked, like production. */
  isAdmin: boolean;
  onClose: () => void;
  onSubmit: (values: SubmitValues) => void;
}

export function SubmitJobModal({
  open,
  teams,
  fixedTeam,
  defaultTeamUid,
  isAdmin,
  onClose,
  onSubmit,
}: SubmitJobModalProps) {
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const askTeam = !fixedTeam && (isAdmin || teams.length > 1);
  const soleTeam = fixedTeam ?? (!askTeam && teams.length === 1 ? teams[0] : null);
  const teamOptions = useMemo(() => teams.map((team) => ({ label: team.name, value: team.uid })), [teams]);

  const resolver = useMemo(() => yupResolver(schemaFor(askTeam)) as unknown as Resolver<FormValues>, [askTeam]);
  const methods = useForm<FormValues>({
    resolver,
    mode: 'onTouched',
    defaultValues: {
      team: null,
      roleTitle: '',
      roleCategory: null,
      seniority: null,
      workMode: null,
      location: '',
      description: '',
      applyUrl: '',
    },
  });
  const { handleSubmit, reset, getValues, setValue } = methods;

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPortalTarget(document.body), []);

  useEffect(() => {
    if (!open) return;
    const preset = askTeam && defaultTeamUid ? teamOptions.find((option) => option.value === defaultTeamUid) : null;
    reset({
      team: preset ?? null,
      roleTitle: '',
      roleCategory: null,
      seniority: null,
      workMode: null,
      location: '',
      description: '',
      applyUrl: '',
    });
  }, [open, askTeam, defaultTeamUid, teamOptions, reset]);

  const submit = handleSubmit((values) => {
    const teamUid = askTeam ? values.team?.value : soleTeam?.uid;
    if (!teamUid) return;
    onSubmit({
      teamUid,
      title: values.roleTitle.trim(),
      category: values.roleCategory!.value,
      seniority: values.seniority?.value || undefined,
      workMode: values.workMode?.value || undefined,
      location: values.location.trim() || undefined,
      applyUrl: values.applyUrl.trim() || undefined,
      description: values.description,
    });
  });

  return (
    <Modal isOpen={open} onClose={onClose} closeOnBackdropClick={false}>
      <div className={dealModalStyles.root}>
        <div className={dealModalStyles.header}>
          <div className={dealModalStyles.headerText}>
            <h2 className={dealModalStyles.title}>Submit a job</h2>
            <p className={dealModalStyles.subtitle}>
              {soleTeam ? `Posted as ${soleTeam.name}. ` : ''}
              The PL team reviews every listing before it goes live on the board.
            </p>
          </div>
          <button type="button" className={dealModalStyles.closeButton} onClick={onClose} aria-label="Close">
            <CloseIcon width={20} height={20} color="#0a0c11" />
          </button>
        </div>

        <div className={dealModalStyles.content}>
          <FormProvider {...methods}>
            <div className={dealModalStyles.form}>
              {askTeam && (
                <FormSelect
                  name="team"
                  label="Team"
                  placeholder="Select a team"
                  options={teamOptions}
                  isRequired
                  menuPortalTarget={portalTarget}
                />
              )}
              <FormField
                name="roleTitle"
                label="Role title"
                placeholder="e.g. Senior Protocol Engineer"
                isRequired
                max={TITLE_MAX}
                maxLength={TITLE_MAX}
              />
              <div className={s.pair}>
                <FormSelect
                  name="roleCategory"
                  label="Category"
                  placeholder="Select"
                  options={toOptions(CATEGORIES)}
                  isRequired
                  menuPortalTarget={portalTarget}
                />
                <FormSelect
                  name="seniority"
                  label="Seniority"
                  placeholder="Select"
                  options={toOptions(SENIORITY)}
                  isClearable
                  menuPortalTarget={portalTarget}
                />
              </div>
              <div className={s.pair}>
                <FormSelect
                  name="workMode"
                  label="Work mode"
                  placeholder="Select"
                  options={toOptions(WORK_MODES)}
                  isClearable
                  menuPortalTarget={portalTarget}
                />
                <FormField name="location" label="Location" placeholder="Add a location" />
              </div>
              <FormEditor
                name="description"
                label="Description"
                placeholder={
                  'What the role is, what they will do, and what you are looking for.\nCompensation and process if you can share them.'
                }
                description="Shown as the job page on the board."
                isRequired
                simplified
                enableMentions={false}
                minHeight={180}
              />
              <FormField
                name="applyUrl"
                label="Link to your own posting (optional)"
                placeholder="https://"
                inputMode="url"
                description="Leave this empty to take applications in LabOS. A link sends Apply to that page."
                onBlur={() => {
                  const next = withHttpProtocol(getValues('applyUrl') ?? '');
                  if (next !== getValues('applyUrl')) setValue('applyUrl', next, { shouldValidate: true });
                }}
              />
            </div>
          </FormProvider>
        </div>

        <div className={dealModalStyles.footer}>
          <Button style="border" variant="neutral" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>Submit for review</Button>
        </div>
      </div>
    </Modal>
  );
}

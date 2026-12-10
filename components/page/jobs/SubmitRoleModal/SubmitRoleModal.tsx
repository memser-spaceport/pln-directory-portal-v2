'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, type Resolver } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { FormField } from '@/components/form/FormField';
import { FormSelect } from '@/components/form/FormSelect';
import type { Option } from '@/components/form/FormSelect/types';
import { FormEditor } from '@/components/form/FormEditor/FormEditor';
import { toast } from '@/components/core/ToastContainer';
import { hasRichTextContent } from '@/components/page/gantry/ideas/SubmitIdeaModal/helpers';
import { fetchJobsFilters } from '@/services/jobs/jobs.service';
import { searchTeamsByName } from '@/services/teams.service';
import { useSubmitRoleStore } from '@/services/jobs/job-submission-store';
import {
  ROLE_SENIORITY_VALUES,
  ROLE_WORK_MODES,
  type JobSubmissionFields,
} from '@/services/jobs/job-submissions';
import { useCanSubmitRole, useJobSubmissionActions } from '@/services/jobs/hooks/useJobSubmissions';
import { useCurrentUserStore } from '@/services/auth/store';
import { useIsLoggedIn } from '@/hooks/useIsLoggedIn';
import { seniorityDisplayLabel, workplaceTypeDisplayLabel } from '@/utils/jobs.utils';

import dealModalStyles from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';

import s from './SubmitRoleModal.module.scss';

interface FormValues {
  team: Option | null;
  roleTitle: string;
  roleCategory: Option | null;
  seniority: Option | null;
  workMode: Option | null;
  locations: (Option | null)[];
  description: string;
  applyUrl: string;
}

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 15000;
const FIRST_TEAMS = 30;
const REMOTE_LOCATION = 'Remote';

const withHttpProtocol = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const locationChoices = (places: string[], rows: (Option | null)[], index: number): Option[] => {
  const current = rows[index]?.value;
  const taken = new Set(rows.map((row, rowIndex) => (rowIndex === index ? '' : row?.value)).filter(Boolean));
  const names = [REMOTE_LOCATION, ...places.filter((name) => name && name !== REMOTE_LOCATION)];
  if (current && !names.includes(current)) names.push(current);
  return names.filter((name) => !taken.has(name)).map((name) => ({ label: name, value: name }));
};

const SENIORITY_OPTIONS: Option[] = ROLE_SENIORITY_VALUES.map((value) => ({
  label: seniorityDisplayLabel(value),
  value,
}));
const WORK_MODE_OPTIONS: Option[] = ROLE_WORK_MODES.map((mode) => ({
  label: workplaceTypeDisplayLabel(mode.value),
  value: mode.value,
}));

const EMPTY: FormValues = {
  team: null,
  roleTitle: '',
  roleCategory: null,
  seniority: null,
    workMode: null,
    locations: [null],
    description: '',
    applyUrl: '',
  };

const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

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
    seniority: requiredOption(),
    workMode: requiredOption(),
    locations: yup
      .array()
      .of(
        yup
          .mixed<Option>()
          .nullable()
          .test('picked', 'Required', (value) => Boolean(value && value.value)),
      )
      .min(1, 'Required')
      .test('unique', 'Choose each location once.', (values) => {
        const picked = (values ?? []).map((value) => value?.value).filter(Boolean);
        return new Set(picked).size === picked.length;
      }),
    description: yup
      .string()
      .test('not-empty-html', 'Required', (value) => hasRichTextContent(value))
      .test('max-length', `Max. ${DESCRIPTION_MAX} characters.`, (value) => plainText(value ?? '').length <= DESCRIPTION_MAX),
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

const toTeamOptions = (hits: unknown): Option[] =>
  Array.isArray(hits)
    ? hits
        .map((hit: { label?: string; value?: string }) =>
          hit?.label && hit?.value ? { label: hit.label, value: hit.value } : null,
        )
        .filter((option): option is Option => option !== null)
        .sort((a, b) => a.label.localeCompare(b.label))
    : [];

export function SubmitRoleModal() {
  const { open, fixedTeam, editing, actions } = useSubmitRoleStore();
  const user = useCurrentUserStore((state) => state.currentUser);
  const isLoggedIn = useIsLoggedIn();
  const { teams, isAdmin } = useCanSubmitRole(user, isLoggedIn);
  const { create, edit } = useJobSubmissionActions();
  const analytics = useJobsAnalytics();
  const [categories, setCategories] = useState<string[]>([]);
  const [places, setPlaces] = useState<string[]>([]);
  const [adminTeams, setAdminTeams] = useState<Option[]>([]);
  const initialTeams = useRef<Option[]>([]);
  const searchTimer = useRef<number | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const askTeam = !editing && (isAdmin || (!fixedTeam && teams.length > 1));
  const soleTeam = editing
    ? { uid: editing.teamUid, name: editing.teamName }
    : !askTeam
      ? (fixedTeam ?? (teams.length === 1 ? teams[0] : null))
      : null;

  const askTeamRef = useRef(askTeam);
  askTeamRef.current = askTeam;
  const resolver = useMemo(
    () =>
      (async (values, context, options) =>
        (yupResolver(schemaFor(askTeamRef.current)) as unknown as Resolver<FormValues>)(
          values,
          context,
          options,
        )) as Resolver<FormValues>,
    [],
  );

  const methods = useForm<FormValues>({
    defaultValues: EMPTY,
    resolver,
    mode: 'onChange',
  });
  const {
    handleSubmit,
    reset,
    setValue,
    getValues,
    watch,
    formState: { isValid },
  } = methods;
  const locationRows = watch('locations');

  useEffect(() => setPortalTarget(document.body), []);

  useEffect(() => {
    if (!open) return;
    const category = editing?.roleCategory
      ? { label: editing.roleCategory, value: editing.roleCategory }
      : null;
    const seniority = editing?.seniority
      ? (SENIORITY_OPTIONS.find((option) => option.value === editing.seniority) ?? {
          label: editing.seniority,
          value: editing.seniority,
        })
      : null;
    const workMode = editing?.workMode
      ? (WORK_MODE_OPTIONS.find((option) => option.value === editing.workMode) ?? {
          label: editing.workMode,
          value: editing.workMode,
        })
      : null;
    reset(
      editing
        ? {
            team: null,
            roleTitle: editing.title,
            roleCategory: category,
            seniority,
            workMode,
            locations: editing.location.length
              ? editing.location.map((value) => ({ label: value, value }))
              : [null],
            description: editing.descriptionHtml ?? '',
            applyUrl: editing.applyUrl ?? '',
          }
        : {
            ...EMPTY,
            team: askTeam && fixedTeam ? { label: fixedTeam.name, value: fixedTeam.uid } : null,
          },
    );
    if (!editing) analytics.onJobSubmitFormOpened({ team_id: fixedTeam?.uid ?? null });
    // Reset once per open. A later teams refresh must not wipe typed text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, fixedTeam?.uid]);

  useEffect(() => {
    if (!open) return;
    void fetchJobsFilters(new URLSearchParams())
      .then((filters) => {
        setCategories(filters.roleCategory.map((item) => item.value).filter(Boolean));
        setPlaces(filters.location.map((item) => item.value).filter(Boolean));
      })
      .catch(() => {
        setCategories([]);
        setPlaces([]);
      });
  }, [open]);

  useEffect(() => {
    if (!open || !isAdmin || editing) return;
    let cancelled = false;
    void searchTeamsByName('').then((hits) => {
      if (cancelled) return;
      const options = toTeamOptions(hits).slice(0, FIRST_TEAMS);
      initialTeams.current = options;
      setAdminTeams(options);
    });
    return () => {
      cancelled = true;
    };
  }, [open, isAdmin, editing]);

  const onTeamInput = (value: string) => {
    if (!isAdmin || editing) return;
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    const query = value.trim();
    if (!query) {
      setAdminTeams(initialTeams.current);
      return;
    }
    searchTimer.current = window.setTimeout(() => {
      void searchTeamsByName(query).then((hits) => setAdminTeams(toTeamOptions(hits)));
    }, 250);
  };

  const selectedCategory = methods.watch('roleCategory')?.value;
  const categoryOptions = (
    selectedCategory && !categories.includes(selectedCategory) ? [selectedCategory, ...categories] : categories
  ).map((value) => ({ label: value, value }));

  const teamOptions = isAdmin
    ? adminTeams
    : teams.map((team) => ({ label: team.name, value: team.uid }));

  const onClose = () => {
    actions.close();
    setAdminTeams([]);
  };

  const submit = handleSubmit(async (values) => {
    const teamUid = askTeam ? values.team?.value : soleTeam?.uid;
    if (!teamUid) return;
    const location = values.locations.map((option) => option?.value).filter((value): value is string => Boolean(value));
    if (location.length === 0 || location.length > 20) {
      methods.setError('locations', { message: 'Choose at least one location.' });
      return;
    }
    const fields: JobSubmissionFields = {
      roleTitle: values.roleTitle.trim(),
      roleCategory: values.roleCategory!.value,
      seniority: values.seniority!.value as JobSubmissionFields['seniority'],
      workMode: values.workMode!.value as JobSubmissionFields['workMode'],
      location,
      descriptionHtml: values.description,
      applyUrl: values.applyUrl.trim() || null,
    };
    try {
      if (editing) {
        await edit.mutateAsync({ item: editing, fields });
        onClose();
        return;
      }
      await create.mutateAsync({ teamUid, fields });
      analytics.onJobSubmitFormSubmitted({ team_id: teamUid });
      toast.success(
        `${fields.roleTitle} is submitted for review. It's in your team's card, marked In review, until the PL team approves it.`,
      );
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The request failed.');
    }
  });

  const pending = create.isPending || edit.isPending;

  return (
    <Modal isOpen={open} onClose={onClose} closeOnBackdropClick={false}>
      <div className={dealModalStyles.root}>
        <div className={dealModalStyles.header}>
          <div className={dealModalStyles.headerText}>
            <h2 className={dealModalStyles.title}>{editing ? 'Edit role' : 'Submit a job'}</h2>
            <p className={dealModalStyles.subtitle}>
              {soleTeam ? `Posted as ${soleTeam.name}. ` : ''}
              {editing
                ? 'Saving does not change the role status.'
                : 'The PL team reviews every listing before it goes live on the board.'}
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
                  onInputChange={isAdmin ? onTeamInput : undefined}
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
                  options={categoryOptions}
                  isRequired
                  menuPortalTarget={portalTarget}
                />
                <FormSelect
                  name="seniority"
                  label="Seniority"
                  placeholder="Select"
                  options={
                    methods.getValues('seniority') &&
                    !SENIORITY_OPTIONS.some((option) => option.value === methods.getValues('seniority')?.value)
                      ? [methods.getValues('seniority') as Option, ...SENIORITY_OPTIONS]
                      : SENIORITY_OPTIONS
                  }
                  isRequired
                  menuPortalTarget={portalTarget}
                />
              </div>
              <div className={s.pair}>
                <FormSelect
                  name="workMode"
                  label="Work mode"
                  placeholder="Select"
                  options={WORK_MODE_OPTIONS}
                  isRequired
                  menuPortalTarget={portalTarget}
                />
                <div className={s.locations}>
                  {(locationRows ?? [null]).map((row, index) => (
                    <div key={`${index}-${row?.value ?? 'empty'}`} className={s.locationRow}>
                      <FormSelect
                        name={`locations.${index}`}
                        label={index === 0 ? 'Location' : undefined}
                        aria-label={index === 0 ? undefined : 'Another location'}
                        placeholder="Select"
                        options={locationChoices(places, locationRows ?? [], index)}
                        isRequired={index === 0}
                        menuPortalTarget={portalTarget}
                      />
                      {(locationRows ?? []).length > 1 && (
                        <button
                          type="button"
                          className={s.removeLocation}
                          onClick={() => {
                            const next = (getValues('locations') ?? []).filter((_, rowIndex) => rowIndex !== index);
                            setValue('locations', next.length ? next : [null], { shouldValidate: true, shouldDirty: true });
                          }}
                          aria-label="Remove location"
                        >
                          <CloseIcon width={16} height={16} color="#455468" />
                        </button>
                      )}
                    </div>
                  ))}
                  {(locationRows ?? []).length < 20 && (
                    <button
                      type="button"
                      className={s.addLocation}
                      onClick={() =>
                        setValue('locations', [...(getValues('locations') ?? []), null], {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                    >
                      <svg viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                      Add a location
                    </button>
                  )}
                </div>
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
                maxLength={DESCRIPTION_MAX}
                showCharCount
                hardLimit
              />
              <FormField
                name="applyUrl"
                label="Link to your own posting (optional)"
                placeholder="https://"
                inputMode="url"
                description="Leave this empty to take applications in LabOS. A link sends Apply to that page."
                onBlur={() => {
                  const next = withHttpProtocol(getValues('applyUrl') ?? '');
                  if (next !== getValues('applyUrl')) setValue('applyUrl', next, { shouldValidate: true, shouldDirty: true });
                }}
              />
            </div>
          </FormProvider>
        </div>

        <div className={dealModalStyles.footer}>
          <Button style="border" variant="neutral" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!isValid || pending}>
            {editing ? 'Save' : 'Submit for review'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

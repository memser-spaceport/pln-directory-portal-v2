'use client';

import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';
import { FormEditor } from '@/components/form/FormEditor/FormEditor';
import { toast } from '@/components/core/ToastContainer';
import { fetchJobsFilters } from '@/services/jobs/jobs.service';
import { searchTeamsByName } from '@/services/teams.service';
import { useSubmitRoleStore } from '@/services/jobs/job-submission-store';
import {
  ROLE_SENIORITY_VALUES,
  ROLE_WORK_MODES,
  type JobSubmissionFields,
  type JobSubmissionTeam,
} from '@/services/jobs/job-submissions';
import { useCanSubmitRole, useJobSubmissionActions } from '@/services/jobs/hooks/useJobSubmissions';
import { useCurrentUserStore } from '@/services/auth/store';
import { useIsLoggedIn } from '@/hooks/useIsLoggedIn';

import s from './SubmitRoleModal.module.scss';

interface FormValues {
  roleTitle: string;
  roleCategory: string;
  seniority: string;
  workMode: string;
  location: string;
  descriptionHtml: string;
}

const EMPTY: FormValues = {
  roleTitle: '',
  roleCategory: '',
  seniority: '',
  workMode: '',
  location: '',
  descriptionHtml: '',
};

const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

export function SubmitRoleModal() {
  const { open, successOpen, fixedTeam, editing, actions } = useSubmitRoleStore();
  const user = useCurrentUserStore((state) => state.currentUser);
  const isLoggedIn = useIsLoggedIn();
  const { teams, isAdmin } = useCanSubmitRole(user, isLoggedIn);
  const { create, edit } = useJobSubmissionActions();
  const analytics = useJobsAnalytics();
  const [teamId, setTeamId] = useState('');
  const [teamQuery, setTeamQuery] = useState('');
  const [teamHits, setTeamHits] = useState<JobSubmissionTeam[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues | 'team', string>>>({});
  const [categories, setCategories] = useState<string[]>([]);

  const methods = useForm<FormValues>({ defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    const next = editing
      ? {
          roleTitle: editing.title,
          roleCategory: editing.roleCategory ?? '',
          seniority: editing.seniority ?? '',
          workMode: editing.workMode ?? '',
          location: editing.location.join(', '),
          descriptionHtml: editing.descriptionHtml ?? '',
        }
      : EMPTY;
    methods.reset(next);
    setTeamId(fixedTeam?.uid ?? (teams.length === 1 ? teams[0].uid : ''));
    setErrors({});
    if (!editing) analytics.onJobSubmitFormOpened({ team_id: fixedTeam?.uid ?? null });
    // The form opens once per `open`. Resetting on every teams refresh would wipe typed text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, fixedTeam?.uid]);

  useEffect(() => {
    if (!open) return;
    void fetchJobsFilters(new URLSearchParams())
      .then((filters) => setCategories(filters.roleCategory.map((item) => item.value).filter(Boolean)))
      .catch(() => setCategories([]));
  }, [open]);

  useEffect(() => {
    if (!open || !isAdmin || fixedTeam) return;
    const query = teamQuery.trim();
    if (query.length < 2) {
      setTeamHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void searchTeamsByName(query).then((hits) => {
        if (!Array.isArray(hits)) return;
        setTeamHits(hits.map((hit: { label: string; value: string }) => ({ uid: hit.value, name: hit.label })));
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open, isAdmin, fixedTeam, teamQuery]);

  const namedTeam =
    fixedTeam ??
    teams.find((team) => team.uid === teamId) ??
    teamHits.find((team) => team.uid === teamId) ??
    null;
  const showPicker = !fixedTeam && !editing && (isAdmin || teams.length > 1);

  const onClose = () => {
    actions.close();
    setTeamQuery('');
    setTeamHits([]);
  };

  const onSubmit = methods.handleSubmit(async (values) => {
    const nextErrors: Partial<Record<keyof FormValues | 'team', string>> = {};
    const title = values.roleTitle.trim();
    if (!title || title.length > 100) nextErrors.roleTitle = 'Enter a title of 100 characters or fewer.';
    const category = values.roleCategory.trim();
    if (!category || category.length > 100) nextErrors.roleCategory = 'Choose a category.';
    if (!ROLE_SENIORITY_VALUES.includes(values.seniority as (typeof ROLE_SENIORITY_VALUES)[number])) {
      nextErrors.seniority = 'Choose a seniority.';
    }
    if (!ROLE_WORK_MODES.some((mode) => mode.value === values.workMode)) nextErrors.workMode = 'Choose a work mode.';
    const location = values.location
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (location.length === 0 || location.length > 20 || location.some((part) => part.length > 200)) {
      nextErrors.location = 'Enter at least one location.';
    }
    const plain = plainText(values.descriptionHtml);
    if (!plain) nextErrors.descriptionHtml = 'Enter a description.';
    else if (plain.length > 4000) nextErrors.descriptionHtml = 'Use 4000 characters or fewer.';
    if (!teamId) nextErrors.team = 'Choose a team.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const fields: JobSubmissionFields = {
      roleTitle: title,
      roleCategory: category,
      seniority: values.seniority as JobSubmissionFields['seniority'],
      workMode: values.workMode as JobSubmissionFields['workMode'],
      location,
      descriptionHtml: values.descriptionHtml,
    };

    try {
      if (editing) {
        await edit.mutateAsync({ item: editing, fields });
        onClose();
        return;
      }
      await create.mutateAsync({ teamUid: teamId, fields });
      analytics.onJobSubmitFormSubmitted({ team_id: teamId });
      actions.showSuccess();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The request failed.');
    }
  });

  return (
    <>
      <Modal isOpen={open} onClose={onClose} closeOnBackdropClick={false}>
        <div className={s.root}>
          <div className={s.header}>
            <div>
              <h2 className={s.title}>{editing ? 'Edit role' : 'Submit a role'}</h2>
              <p className={s.subtitle}>
                {editing
                  ? 'Saving does not change the role status.'
                  : 'The role waits for review before it goes on the board.'}
              </p>
              {namedTeam && !showPicker && <p className={s.teamName}>{namedTeam.name}</p>}
            </div>
            <button type="button" className={s.closeButton} onClick={onClose} aria-label="Close">
              <CloseIcon width={20} height={20} />
            </button>
          </div>
          <FormProvider {...methods}>
            <form className={s.form} onSubmit={onSubmit}>
              {showPicker && !isAdmin && (
                <label className={s.field}>
                  Team
                  <select value={teamId} onChange={(event) => setTeamId(event.target.value)}>
                    <option value="">Choose a team</option>
                    {teams.map((team) => (
                      <option key={team.uid} value={team.uid}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  {errors.team && <span className={s.error}>{errors.team}</span>}
                </label>
              )}
              {showPicker && isAdmin && (
                <label className={s.field}>
                  Team
                  <input
                    value={teamQuery}
                    placeholder="Search teams"
                    onChange={(event) => {
                      setTeamQuery(event.target.value);
                      setTeamId('');
                    }}
                  />
                  {namedTeam && <span className={s.hint}>{namedTeam.name}</span>}
                  {errors.team && <span className={s.error}>{errors.team}</span>}
                  {teamHits.length > 0 && (
                    <ul className={s.searchList}>
                      {teamHits.map((team) => (
                        <li key={team.uid}>
                          <button
                            type="button"
                            onClick={() => {
                              setTeamId(team.uid);
                              setTeamQuery(team.name);
                              setTeamHits([]);
                            }}
                          >
                            {team.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </label>
              )}
              <label className={s.field}>
                Title
                <input maxLength={100} {...methods.register('roleTitle')} />
                {errors.roleTitle && <span className={s.error}>{errors.roleTitle}</span>}
              </label>
              <label className={s.field}>
                Category
                {categories.length > 0 ? (
                  <select {...methods.register('roleCategory')}>
                    <option value="">Choose a category</option>
                    {(methods.getValues('roleCategory') && !categories.includes(methods.getValues('roleCategory'))
                      ? [methods.getValues('roleCategory'), ...categories]
                      : categories
                    ).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input maxLength={100} {...methods.register('roleCategory')} />
                )}
                {errors.roleCategory && <span className={s.error}>{errors.roleCategory}</span>}
              </label>
              <label className={s.field}>
                Seniority
                <select {...methods.register('seniority')}>
                  <option value="">Choose a seniority</option>
                  {ROLE_SENIORITY_VALUES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                {errors.seniority && <span className={s.error}>{errors.seniority}</span>}
              </label>
              <label className={s.field}>
                Work mode
                <select {...methods.register('workMode')}>
                  <option value="">Choose a work mode</option>
                  {ROLE_WORK_MODES.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
                {errors.workMode && <span className={s.error}>{errors.workMode}</span>}
              </label>
              <label className={s.field}>
                Location
                <input placeholder="City or Remote" {...methods.register('location')} />
                {errors.location && <span className={s.error}>{errors.location}</span>}
              </label>
              <FormEditor
                name="descriptionHtml"
                label="Description"
                placeholder="What will this person do?"
                maxLength={4000}
                showCharCount
                simplified
                isRequired
              />
              {errors.descriptionHtml && <span className={s.error}>{errors.descriptionHtml}</span>}
              <div className={s.actions}>
                <Button type="button" variant="neutral" style="border" size="m" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" size="m" disabled={create.isPending || edit.isPending}>
                  {editing ? 'Save' : 'Submit'}
                </Button>
              </div>
            </form>
          </FormProvider>
        </div>
      </Modal>
      <Modal isOpen={successOpen} onClose={actions.closeSuccess}>
        <div className={s.root}>
          <h2 className={s.title}>Role submitted</h2>
          <p className={s.subtitle}>The role was submitted and waits for review.</p>
          <div className={s.actions}>
            <Button type="button" size="m" onClick={actions.closeSuccess}>
              Back to Job Board
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

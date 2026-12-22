'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';

import { formatRelativeDays, workplaceTypeDisplayLabel } from '@/utils/jobs.utils';
import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';

import { Tag } from '@/components/ui/Tag';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { GenericFilterToggle } from '@/components/common/filters/GenericFilterToggle';
import { SearchInput } from '@/components/common/filters/SearchInput';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import btn from '@/components/common/Button/Button.module.scss';
import back from '@/components/ui/BackButton/BackButton.module.scss';
import row from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/ReferRoleRow.module.scss';
import { ClockIcon } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/Icons';
// Demo Day's team row: white card, the house two-layer shadow, hover lift, divider, and its light-brand buttons.
import dd from '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamProfileCard/TeamProfileCard.module.scss';
import mp from '../members/MembersPrototype.module.scss';
import { FollowToast } from '../follow-shared/FollowToast';

import fb from '../follow-shared/FollowButton.module.scss';
import rowTone from './JobReferRoleRow.module.scss';
import { CandidateMemberPage } from '../team-profile/CandidateMemberPage';
import { EnvelopeIcon } from '../team-profile/icons';
import { AppliedFilterChips, type AppliedChip } from './AppliedFilterChips';
import { CandidateCvModal } from './CandidateCvModal';
import { ReachOutModal } from './ReachOutModal';
import { AiBrief, CvSummarySection } from './CvSummary';
import { openPoolAgent, useAgentReachOut } from './poolAgent';
import { AgentMark } from '../agent/AgentMark';
import page from '../team-profile/TeamCandidatesPage.module.scss';
import board from './JobBoardPrototype.module.scss';

import {
  CANDIDATE_POOL,
  POOL_SORT_OPTIONS,
  matchPool,
  matchesRoleKeywords,
  roleKeywords,
  sortPool,
  type PoolCandidate,
  type PoolSort,
  type WorkplacePref,
} from './candidatePool';
import { useCandidatePoolStore } from './candidatePoolStore';
import { JOB_SEARCH_STATUS_OPTIONS, jobSearchStatusDisplayLabel } from './viewerState';
import s from './CandidatePoolPage.module.scss';

/**
 * **Candidates** — the board's second page, beside Jobs (2026-12-14: "remove
 * All and Applied tabs and add Jobs and Candidates"; a subpage in the Job Board
 * navbar menu, not a tab, since 2026-12-15). Everyone on the board who
 * is looking for work, for a recruiter (a team lead or an admin) who wants to
 * see who is available in general rather than who answered one posting. The
 * candidate pool from the 2026-12-10 standup: job aspirants only, searchable by
 * CV, newest first or by profile completeness.
 *
 * **2026-12-14 standup.** Visible to every signed-in network member, not only
 * leads. A context line says who these people are (not network members). One
 * person per row on Demo Day's team card, scannable without opening: photo,
 * name, role, years, location, search status, what they want, top skills, and
 * when they joined. Newest first, never "recently applied". Each row has a CV
 * action (a quick viewer with previous / next) and Reach out (one message, a
 * toast). A viewer whose team has open roles can narrow the list to one of
 * them by the role's keywords: a filter, never a score.
 *
 * **The same page frame as Jobs.** The board's rail
 * (`FiltersSidePanel`) and toolbar (title, sort, Submit a job) stay
 * where they are; the page swaps what is inside them. The rail asks the two
 * questions a recruiter has about people looking for work, how actively and
 * where, plus a search that also reads CV text. The list is
 * rows (Demo Day's team card, one person per row; see the 2026-12-14 note).
 *
 * Pressing a card opens the person's page, as a members card opens
 * `/members/<id>`: the Job search card, steps through the list, and Reach out as the
 * one press. Completeness only orders the list and is never drawn (lesson 26).
 *
 * The pieces are exported separately because the board places them: rail,
 * mobile drawer, title count, sort, grid, and the profile page.
 */

/** The country half of "City, Country"; "Remote" stays itself. */
const countryOf = (location: string) => location.split(',').pop()!.trim();

const decode = (raw: string | null) => (raw ? raw.split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean) : []);

const COUNTED_PARAMS = ['q', 'role', 'cv', 'skill', 'status', 'workplace', 'country'];

/* The board's own Workplace type values and labels, so a recruiter filters
   people with the words the Jobs rail uses for roles. */
const WORKPLACE_VALUES = ['remote', 'in-office', 'hybrid'] as const;

const getWorkplaces = createFilterGetter(
  WORKPLACE_VALUES.map((value) => ({
    value,
    disabled: false,
    count: CANDIDATE_POOL.filter((c) => c.workplaces.includes(value)).length,
  })),
  { formatLabel: (item) => workplaceTypeDisplayLabel(item.value) },
);

/* Skills as quick filters (Anuj, 2026-12-14: "Should some of the skills or
   keywords be quick keywords filters?"). Every skill on a profile, most
   common first, with the rail's own search for the long tail. */
const getSkills = createFilterGetter(
  Array.from(new Set(CANDIDATE_POOL.flatMap((c) => c.skills)))
    .map((value) => ({
      value,
      disabled: false,
      count: CANDIDATE_POOL.filter((c) => c.skills.includes(value)).length,
    }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)),
);

/* CV (2026-12-21 standup, Anuj: "profiles with CV versus profiles without CV"; LAB-3740 names it a separate
   Goal): two values, so a lead can go straight to people with a CV to read. */
const CV_LABELS: Record<string, string> = { with: 'With CV', without: 'No CV' };
const getCv = createFilterGetter(
  (['with', 'without'] as const).map((value) => ({
    value,
    disabled: false,
    count: CANDIDATE_POOL.filter((c) => (value === 'with' ? !!c.cv : !c.cv)).length,
  })),
  { formatLabel: (item) => CV_LABELS[item.value] },
);

const getStatuses = createFilterGetter(
  JOB_SEARCH_STATUS_OPTIONS.map((o) => ({
    value: o.value,
    disabled: false,
    count: CANDIDATE_POOL.filter((c) => c.jobSearchStatus === o.value).length,
  })),
  { formatLabel: (item) => jobSearchStatusDisplayLabel(item.value) },
);

const getCountries = createFilterGetter(
  Array.from(new Set(CANDIDATE_POOL.map((c) => countryOf(c.location))))
    .sort((a, b) => (a === 'Remote' ? 1 : b === 'Remote' ? -1 : a.localeCompare(b)))
    .map((value) => ({
      value,
      disabled: false,
      count: CANDIDATE_POOL.filter((c) => countryOf(c.location) === value).length,
    })),
);

/** The list as the rail, search and sort have it, and the open person. */
export function useCandidatePool() {
  const { params, setParam } = useCandidatePoolStore();
  const sort = (params.get('sort') as PoolSort | null) ?? 'newest';
  const roleKey = params.get('role');
  const term = (params.get('q') ?? '').trim();
  const statusKey = params.get('status');
  const countryKey = params.get('country');
  const workplaceKey = params.get('workplace');
  const skillKey = params.get('skill');
  const cvKey = params.get('cv');
  const withRelocation = params.get('relocate') === 'true';

  const shown = useMemo(() => {
    const statuses = decode(statusKey);
    const countries = decode(countryKey);
    const workplaces = decode(workplaceKey);
    const skills = decode(skillKey);
    const roles = decode(roleKey);
    const cvs = decode(cvKey);
    return sortPool(CANDIDATE_POOL, sort).filter(
      (c) =>
        (!statuses.length || statuses.includes(c.jobSearchStatus)) &&
        /* Based there, or (with the toggle on) willing to move there. */
        (!countries.length || countries.includes(countryOf(c.location)) || (withRelocation && c.openToRelocation)) &&
        (!workplaces.length || workplaces.some((w) => c.workplaces.includes(w as WorkplacePref))) &&
        (!skills.length || skills.some((sk) => c.skills.includes(sk))) &&
        (!cvs.length || cvs.includes(c.cv ? 'with' : 'without')) &&
        (!term || matchPool(c, term) !== false) &&
        (!roles.length || roles.some((r) => matchesRoleKeywords(c, roleKeywords(r)))),
    );
  }, [sort, term, statusKey, countryKey, workplaceKey, skillKey, cvKey, withRelocation, roleKey]);

  const openId = params.get('open');
  const position = shown.findIndex((c) => c.id === openId);
  return {
    shown,
    sort,
    setSort: (value: PoolSort) => setParam('sort', value === 'newest' ? undefined : value),
    roles: decode(roleKey),
    open: position >= 0 ? shown[position] : null,
    position,
    setOpen: (id: string | null) => setParam('open', id ?? undefined),
  };
}

/**
 * The rail's body, in the board's `FiltersSidePanel`.
 *
 * **Your team's open roles** comes first for a viewer whose team is hiring
 * (Anuj, 2026-12-14, on the old "Match to role: Any role" dropdown above the
 * list: "This is subtle, can we make this more visible and change copy to
 * reflect this filters by open roles in their company"). It is a filter, so it
 * joins the rail as the first section, as a checkbox list that holds ten roles
 * as easily as two, with a count per role and a chip above the list when set.
 * The count is how many people mention the role's keywords: a filter, never a
 * score (standup 2026-12-14).
 */
export function CandidatePoolFilters({
  onClose,
  roles = [],
  teamName,
}: {
  onClose?: () => void;
  roles?: string[];
  teamName?: string;
}) {
  const { params, setParam, clearParams } = useCandidatePoolStore();
  const appliedFiltersCount = COUNTED_PARAMS.filter((k) => params.get(k)).length;
  const rolesKey = roles.join('\n');
  const getRoles = useMemo(
    () =>
      createFilterGetter(
        roles.map((value) => ({
          value,
          disabled: false,
          count: CANDIDATE_POOL.filter((c) => matchesRoleKeywords(c, roleKeywords(value))).length,
        })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rolesKey],
  );

  return (
    <FiltersSidePanel onClose={onClose} clearParams={clearParams} appliedFiltersCount={appliedFiltersCount} hideFooter>
      <FilterSection title="Search for a Candidate">
        <SearchInput
          value={params.get('q') ?? ''}
          onChange={(value: string) => setParam('q', value.trim() || undefined)}
          placeholder="Search by name, skill, or role"
        />
      </FilterSection>
      {roles.length > 0 && (
        <FilterSection
          title={teamName ? `${teamName}'s open roles` : "Your team's open roles"}
          description="People whose profile or CV fits the role"
        >
          <GenericCheckboxList
            paramKey="role"
            placeholder="Search roles..."
            filterStore={useCandidatePoolStore}
            useGetDataHook={getRoles}
            hideSearch
          />
        </FilterSection>
      )}
      <FilterSection title="CV">
        <GenericCheckboxList
          paramKey="cv"
          placeholder="Search..."
          filterStore={useCandidatePoolStore}
          useGetDataHook={getCv}
          hideSearch
        />
      </FilterSection>
      <FilterSection title="Skills">
        <GenericCheckboxList
          paramKey="skill"
          placeholder="Search skills..."
          filterStore={useCandidatePoolStore}
          useGetDataHook={getSkills}
        />
      </FilterSection>
      <FilterSection title="Job Search Status">
        <GenericCheckboxList
          paramKey="status"
          placeholder="Search status..."
          filterStore={useCandidatePoolStore}
          useGetDataHook={getStatuses}
          hideSearch
        />
      </FilterSection>
      {/* Where someone lives is not where they will work (Anuj, 2026-12-14:
          "someone may be in a location but may be open to relocation or remote
          work"). Workplace type asks how they will work, in the Jobs rail's own
          words; the toggle under Location keeps people who would move. */}
      <FilterSection title="Workplace type">
        <GenericCheckboxList
          paramKey="workplace"
          placeholder="Search workplace types..."
          filterStore={useCandidatePoolStore}
          useGetDataHook={getWorkplaces}
          hideSearch
        />
      </FilterSection>
      <FilterSection title="Location">
        <GenericCheckboxList
          paramKey="country"
          placeholder="Search locations..."
          filterStore={useCandidatePoolStore}
          useGetDataHook={getCountries}
          hideSearch
        />
        <GenericFilterToggle
          label="Include people open to relocating"
          paramKey="relocate"
          filterStore={useCandidatePoolStore}
          className={s.relocateToggle}
        />
      </FilterSection>
    </FiltersSidePanel>
  );
}

/** Phones: the board's filter-and-sort drawer, holding this rail. */
export function CandidatePoolMobileFilters({ roles, teamName }: { roles?: string[]; teamName?: string }) {
  const { params, clearParams } = useCandidatePoolStore();
  const { sort, setSort } = useCandidatePool();
  return (
    <MobileFilterWrapper
      filterCount={COUNTED_PARAMS.filter((k) => params.get(k)).length}
      currentSort={sort}
      sortOptions={POOL_SORT_OPTIONS}
      sortByLabel="Sort by:"
      onSortChange={(v) => setSort(v as PoolSort)}
      onClearFilters={clearParams}
      renderFilter={(onClose) => <CandidatePoolFilters onClose={onClose} roles={roles} teamName={teamName} />}
    />
  );
}

/** "8 yrs" — years of work, when there is any history. */
const yearsLabel = (years: number | null) => (years === null ? null : `${years} ${years === 1 ? 'yr' : 'yrs'}`);

/**
 * Who these people are, above the list (standup 2026-12-14). They are not
 * network members, and nothing else on the page says so. Anuj (2026-12-14):
 * "need to improve this copy". The first version spent two sentences on how
 * they got here; this one says the three things a recruiter needs: where they
 * are from, why they are here, and that writing to them is welcome.
 */
function PoolContext() {
  return (
    <p className={s.context}>
      <InfoIcon />
      <span>
        Candidates from outside the PL network. Each applied to a role on this board and is happy to hear from network
        teams.
      </span>
    </p>
  );
}

/** "Remote or hybrid · Open to relocating": how they will work, beside where they live. */
const workLine = (c: PoolCandidate) => {
  // "Remote" as a location already says remote; don't print it twice.
  const workplaces = c.location === 'Remote' ? c.workplaces.filter((w) => w !== 'remote') : c.workplaces;
  if (!workplaces.length && !c.openToRelocation) return null;
  const modes = workplaces.map((w, i) => {
    const label = workplaceTypeDisplayLabel(w);
    return i === 0 ? label : label.toLowerCase();
  });
  const how = modes.length > 1 ? `${modes.slice(0, -1).join(', ')} or ${modes[modes.length - 1]}` : modes[0];
  return [how, c.openToRelocation ? 'Open to relocating' : null].filter(Boolean).join(' · ');
};

/** One person, one row: Demo Day's team card laid out as a row. */
function CandidateRow({
  c,
  onOpen,
  onCv,
  onReachOut,
}: {
  c: PoolCandidate;
  onOpen: () => void;
  onCv: (() => void) | null;
  onReachOut: () => void;
}) {
  const facts = [yearsLabel(c.years), c.location].filter(Boolean).join(' · ');
  const topSkills = c.skills.slice(0, 3);
  const more = c.skills.length - topSkills.length;
  return (
    <article className={clsx(dd.profileCard, dd.profileCardClickable, s.row)} onClick={onOpen}>
      <img className={s.photo} src={c.avatar} alt="" width={56} height={56} />
      <div className={s.rowMain}>
        <div className={s.rowHead}>
          <button
            type="button"
            className={s.name}
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            {c.name}
          </button>
          <span className={clsx(s.statusPill, c.jobSearchStatus === 'actively-looking' && s.statusActive)}>
            {jobSearchStatusDisplayLabel(c.jobSearchStatus)}
          </span>
        </div>
        <p className={s.roleLine}>
          {c.title} · {c.team}
          {facts && <span className={s.facts}> · {facts}</span>}
        </p>
        {/* LAB-3740: key skills and experience. No "Looking for" line on the row (2026-12-22, Polina): the
            summary is what a lead scans for; what they want stays in the profile's Job search section. */}
        <AiBrief candidate={c} />
        {workLine(c) && <p className={s.workLine}>{workLine(c)}</p>}
        <div className={s.skills}>
          {topSkills.map((sk) => (
            <Tag key={sk} value={sk} variant="secondary" />
          ))}
          {more > 0 && <span className={s.moreSkills}>+{more}</span>}
        </div>
      </div>
      <div className={s.rowSide}>
        <span className={s.joined}>Joined {formatRelativeDays(c.joinedAt)}</span>
        <div className={s.rowActions} onClick={(e) => e.stopPropagation()}>
          {onCv ? (
            <button type="button" className={dd.secondaryButton} onClick={onCv}>
              <DocIcon /> CV
            </button>
          ) : (
            <span className={s.noCv}>No CV</span>
          )}
          <button type="button" className={dd.secondaryButton} onClick={onReachOut}>
            <EnvelopeIcon size={14} /> Reach out
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * The list under the toolbar: context line, Match to role (for a viewer whose team
 * has open roles), what the rail is narrowed to, and one row per person. Owns
 * the CV viewer and the Reach out modal, which both act on the rows.
 */
export function CandidatePoolList() {
  const { shown, setOpen, roles } = useCandidatePool();
  const { params, setParam, clearParams } = useCandidatePoolStore();
  const [cvId, setCvId] = useState<string | null>(null);
  const [reachOut, setReachOut] = useState<PoolCandidate | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (!sentTo) return;
    const timer = window.setTimeout(() => setSentTo(null), 4000);
    return () => window.clearTimeout(timer);
  }, [sentTo]);

  const withCv = shown.filter((c) => c.cv);

  const chips: AppliedChip[] = [];
  const q = params.get('q');
  if (q) chips.push({ id: 'q', label: `“${q}”`, onRemove: () => setParam('q', undefined) });
  const chipLabel = (key: string, v: string) =>
    key === 'status'
      ? jobSearchStatusDisplayLabel(v as PoolCandidate['jobSearchStatus'])
      : key === 'workplace'
        ? workplaceTypeDisplayLabel(v)
        : key === 'cv'
          ? CV_LABELS[v] ?? v
        : key === 'role'
          ? `Fits ${v}`
          : v;
  for (const key of ['role', 'cv', 'skill', 'status', 'workplace', 'country'] as const) {
    const values = decode(params.get(key));
    for (const v of values) {
      chips.push({
        id: `${key}:${v}`,
        label: chipLabel(key, v),
        onRemove: () => setParam(key, values.filter((x) => x !== v).join(URL_QUERY_VALUE_SEPARATOR) || undefined),
      });
    }
  }
  if (params.get('relocate') === 'true' && params.get('country')) {
    chips.push({ id: 'relocate', label: 'Open to relocating', onRemove: () => setParam('relocate', undefined) });
  }
  const keywords = Array.from(new Set(roles.flatMap((r) => roleKeywords(r))));

  const openProfile = (id: string) => {
    setOpen(id);
    window.scrollTo(0, 0);
    document.body.scrollTo?.(0, 0);
  };

  return (
    <div className={s.list}>
      <PoolContext />

      <AppliedFilterChips chips={chips} onClearAll={clearParams} />

      {/* What a role filter actually reads, so it can be checked: a keyword
          match, not a score (standup 2026-12-14). */}
      {keywords.length > 0 && (
        <p className={s.roleKeywords}>
          Showing profiles or CVs that mention{' '}
          {keywords.map((k, i) => (
            <span key={k}>
              {i > 0 && (i === keywords.length - 1 ? ' or ' : ', ')}
              <strong>{k}</strong>
            </span>
          ))}
        </p>
      )}

      {shown.length === 0 ? (
        <div className={mp.empty}>
          <span className={mp.emptyTitle}>No candidates found</span>
          <span className={mp.emptyText}>
            Try a different search or{' '}
            <button type="button" className={board.emptyLink} onClick={clearParams}>
              clear the filters
            </button>
            .
          </span>
        </div>
      ) : (
        <div className={s.rows}>
          {shown.map((c) => (
            <CandidateRow
              key={c.id}
              c={c}
              onOpen={() => openProfile(c.id)}
              onCv={c.cv ? () => setCvId(c.id) : null}
              onReachOut={() => setReachOut(c)}
            />
          ))}
        </div>
      )}

      <CandidateCvModal
        people={withCv}
        openId={cvId}
        onOpen={setCvId}
        onClose={() => setCvId(null)}
        onReachOut={(c) => setReachOut(c)}
        onAskAgent={(c) => {
          setCvId(null);
          openProfile(c.id);
          openPoolAgent(c.id);
        }}
      />
      <ReachOutModal
        candidate={reachOut}
        onClose={() => setReachOut(null)}
        onSend={(c) => {
          setReachOut(null);
          setSentTo(c.name.split(' ')[0]);
        }}
      />
      {sentTo && <FollowToast>Message sent to {sentTo}.</FollowToast>}
    </div>
  );
}

const InfoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={s.contextIcon}>
    <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 7.25V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="5" r="0.875" fill="currentColor" />
  </svg>
);

const DocIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M9.5 1.75H4.25A1.5 1.5 0 0 0 2.75 3.25v9.5a1.5 1.5 0 0 0 1.5 1.5h7.5a1.5 1.5 0 0 0 1.5-1.5V5L9.5 1.75Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M9.5 1.75V5h3.25M5.5 8.5h5M5.5 11h3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** One candidate's page, in the board's place, as a member card opens `/members/<id>`. */
export function CandidateProfilePage() {
  const { shown, open, position, setOpen } = useCandidatePool();
  const [reachOut, setReachOut] = useState<PoolCandidate | null>(null);
  /** The agent's drafted message, when Reach out was opened from it. */
  const [draft, setDraft] = useState('');
  const [cvId, setCvId] = useState<string | null>(null);
  useAgentReachOut(
    useCallback(
      ({ id, message }: { id: string; message: string }) => {
        const c = shown.find((x) => x.id === id);
        if (!c) return;
        setDraft(message);
        setReachOut(c);
      },
      [shown],
    ),
  );
  const [sentTo, setSentTo] = useState<string | null>(null);
  useEffect(() => {
    if (!sentTo) return;
    const timer = window.setTimeout(() => setSentTo(null), 4000);
    return () => window.clearTimeout(timer);
  }, [sentTo]);

  // Braces: newer Chrome returns a Promise from scrollTo, and an effect may only return a cleanup.
  // The body is the scroll container on prototype routes, so scroll both.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.scrollTo?.(0, 0);
  }, [open?.id]);

  if (!open) return null;

  return (
    <div className={board.candidatesHost}>
      <div className={clsx(page.page, s.profilePage)}>
        <button type="button" className={clsx(back.backBtn, page.back)} onClick={() => setOpen(null)}>
          <BackIcon /> Back to candidates
        </button>
        <div className={clsx(page.paneBar, s.paneBarGap)}>
          <div className={page.paneNav}>
            <button
              type="button"
              className={clsx(btn.root, btn.small, btn.border, btn.neutral, page.stepBtn)}
              onClick={() => setOpen(shown[position - 1].id)}
              disabled={position <= 0}
              aria-label="Previous candidate"
            >
              <CaretLeftIcon width={16} height={16} />
            </button>
            <button
              type="button"
              className={clsx(btn.root, btn.small, btn.border, btn.neutral, page.stepBtn)}
              onClick={() => setOpen(shown[position + 1].id)}
              disabled={position >= shown.length - 1}
              aria-label="Next candidate"
            >
              <CaretRightIcon width={16} height={16} />
            </button>
            <span className={page.position}>
              {position + 1} of {shown.length}
            </span>
          </div>
          <div className={page.paneActions}>
            <button type="button" className={clsx(btn.root, btn.small, btn.link, btn.primary, s.askAgent)} onClick={() => openPoolAgent(open.id)}>
              <AgentMark size={16} />
              Ask the agent
            </button>
            <button
              type="button"
              className={clsx(btn.root, btn.small, btn.fill, btn.primary, fb.glossy, page.actionLink)}
              onClick={() => {
                setDraft('');
                setReachOut(open);
              }}
            >
              <EnvelopeIcon size={14} />
              Reach out
            </button>
          </div>
        </div>
        <CandidateMemberPage
          key={open.id}
          candidate={open}
          application={
            <>
            <DetailsSection>
              <DetailsSectionHeader title="Job search">
                <span className={clsx(row.relative, rowTone.relativeTone)}>
                  <ClockIcon />
                  Joined {formatRelativeDays(open.joinedAt)}
                </span>
              </DetailsSectionHeader>
              <DetailsSectionGreyContentContainer>
                <p className={s.searchFacts}>
                  <span className={s.status}>{jobSearchStatusDisplayLabel(open.jobSearchStatus)}</span>
                  {' · '}
                  Looking for {open.lookingFor.charAt(0).toLowerCase() + open.lookingFor.slice(1)}
                </p>
              </DetailsSectionGreyContentContainer>
            </DetailsSection>
            <CvSummarySection candidate={open} onOpenCv={open.cv ? () => setCvId(open.id) : undefined} />
            </>
          }
        />
      </div>
      <ReachOutModal
        candidate={reachOut}
        initialMessage={draft}
        onClose={() => setReachOut(null)}
        onSend={(c) => {
          setReachOut(null);
          setSentTo(c.name.split(' ')[0]);
        }}
      />
      <CandidateCvModal
        people={shown.filter((c) => c.cv)}
        openId={cvId}
        onOpen={(id) => {
          setCvId(id);
          setOpen(id);
        }}
        onClose={() => setCvId(null)}
        onReachOut={(c) => {
          setCvId(null);
          setDraft('');
          setReachOut(c);
        }}
        onAskAgent={(c) => {
          setCvId(null);
          openPoolAgent(c.id);
        }}
      />
      {sentTo && <FollowToast>Message sent to {sentTo}.</FollowToast>}
    </div>
  );
}

const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M11 14L5 8L11 2" stroke="#5E718D" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

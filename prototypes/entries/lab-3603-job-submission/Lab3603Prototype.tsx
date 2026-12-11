'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';

import { toast } from '@/components/core/ToastContainer';

import { AgentSubmitView } from './AgentSubmitView';
import { JobBoardView } from './JobBoardView';
import { SubmitJobModal, type SubmitValues } from './SubmitJobModal';
import { TeamJobsView, type TeamTab } from './TeamJobsView';
import { TelegramNotice } from './TelegramNotice';
import { VIEWERS, defaultTeamUid, eligibleTeams, teamFor, viewerFor, type ViewerKey } from './access';
import { MOCK_JOBS, MOCK_TEAMS, type JobSource, type MockJob } from './mocks';
import s from './Lab3603.module.scss';

/**
 * LAB-3603 (Goal LAB-2427): simpler job submission, and ways for reviewers to find jobs in review.
 *
 * - R1, R8, R9: the team page shows "Open Jobs" and, for the team's approved members and Directory Admins,
 *   an "In review" tab. Each tab shows its count.
 * - R2, R3, R4: the Job Board form starts on the eligible primary team and stays editable. Only Team,
 *   Role title, Category and Description are required. On a team page the team is fixed.
 * - R5, R6: mock LabOS Agent and MCP submissions with a review step, a confirm and a receipt.
 * - R7: a Directory Admin filters the Job Board to "In review", with an empty state.
 * - Board cards: team members (own teams) and admins (all teams) switch each card between
 *   All jobs and In review. Other viewers get no control, counts or private rows.
 * - R10, R11: a mock Telegram Asks alert links to the team's In review view through the same access check.
 *
 * Access follows the written Goal: approved members see their own team's jobs in review, Directory Admins see all.
 * Everything is mocked: no API, auth, members or Telegram. The dashed band and notes are review scaffolding.
 * URL state: ?view=board|team|telegram|agent|mcp &viewer=multi|single|outsider|signed-out|admin
 *            &team=team-alpha|team-beta|team-gamma &jobs=in-review &review=1 &empty=1 &noprimary=1
 */

type View = 'board' | 'team' | 'telegram' | 'agent' | 'mcp';

const VIEWS: { key: View; label: string }[] = [
  { key: 'board', label: 'Job Board' },
  { key: 'team', label: 'Team page' },
  { key: 'telegram', label: 'Telegram Asks' },
  { key: 'agent', label: 'LabOS Agent' },
  { key: 'mcp', label: 'LabOS MCP' },
];

const SOURCE_BY_VIEW: Record<View, JobSource> = {
  board: 'Job Board',
  team: 'Team page',
  telegram: 'Job Board',
  agent: 'LabOS Agent',
  mcp: 'LabOS MCP',
};

export default function Lab3603Prototype() {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<View>('board');
  const [viewerKey, setViewerKey] = useState<ViewerKey>('multi');
  const [teamUid, setTeamUid] = useState<string>('team-alpha');
  const [tab, setTab] = useState<TeamTab>('open');
  const [fromLink, setFromLink] = useState(false);
  const [inReviewOnly, setInReviewOnly] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [noPrimary, setNoPrimary] = useState(false);
  const [added, setAdded] = useState<MockJob[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [highlightUid, setHighlightUid] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    const nextView = params.get('view') as View | null;
    if (nextView && VIEWS.some((item) => item.key === nextView)) setView(nextView);
    setViewerKey(viewerFor(params.get('viewer')).key);
    const team = params.get('team');
    if (team && MOCK_TEAMS.some((item) => item.uid === team)) setTeamUid(team);
    if (params.get('jobs') === 'in-review') {
      setTab('review');
      setFromLink(true);
    }
    setInReviewOnly(params.get('review') === '1');
    setEmpty(params.get('empty') === '1');
    setNoPrimary(params.get('noprimary') === '1');
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams();
    params.set('view', view);
    params.set('viewer', viewerKey);
    if (view === 'team') params.set('team', teamUid);
    if (view === 'team' && fromLink) params.set('jobs', 'in-review');
    if (view === 'board' && inReviewOnly) params.set('review', '1');
    if (empty) params.set('empty', '1');
    if (noPrimary) params.set('noprimary', '1');
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [mounted, view, viewerKey, teamUid, fromLink, inReviewOnly, empty, noPrimary]);

  const viewer = viewerFor(viewerKey);
  const jobs = useMemo(() => {
    const base = empty ? MOCK_JOBS.filter((job) => job.status === 'LIVE') : MOCK_JOBS;
    return [...added, ...base];
  }, [added, empty]);
  const notices = jobs.filter((job) => job.status === 'IN_REVIEW');

  const addJob = (values: SubmitValues, source: JobSource): MockJob => {
    const job: MockJob = {
      uid: `job-new-${Date.now()}`,
      teamUid: values.teamUid,
      title: values.title,
      category: values.category,
      seniority: values.seniority,
      workMode: values.workMode,
      location: values.location,
      applyUrl: values.applyUrl,
      description: values.description,
      status: 'IN_REVIEW',
      source,
      postedLabel: 'Submitted just now',
    };
    setAdded((list) => [job, ...list]);
    setHighlightUid(job.uid);
    return job;
  };

  const onFormSubmit = (values: SubmitValues) => {
    const job = addJob(values, SOURCE_BY_VIEW[view]);
    setModalOpen(false);
    toast.success(
      `${job.title} is submitted for review. It's in your team's card, marked In review, until the PL team approves it.`,
    );
  };

  const openTeamReview = (uid: string, jobUid: string | null) => {
    setTeamUid(uid);
    setTab('review');
    setFromLink(true);
    setHighlightUid(jobUid);
    setView('team');
  };

  if (!mounted) return <div className={s.root} />;

  const fixedTeam = view === 'team' ? teamFor(teamUid) : null;

  return (
    <div className={s.root}>
      <div className={s.protoBar}>
        <span className={s.protoTag}>Prototype · LAB-3603</span>
        <Group label="Surface">
          {VIEWS.map((item) => (
            <Option
              key={item.key}
              active={view === item.key}
              onClick={() => {
                setView(item.key);
                if (item.key === 'team') setFromLink(false);
              }}
            >
              {item.label}
            </Option>
          ))}
        </Group>
        <Group label="Viewer">
          {VIEWERS.map((item) => (
            <Option key={item.key} active={viewerKey === item.key} onClick={() => setViewerKey(item.key)}>
              {item.label}
            </Option>
          ))}
        </Group>
        {view === 'team' && (
          <Group label="Team page">
            {MOCK_TEAMS.map((team) => (
              <Option
                key={team.uid}
                active={teamUid === team.uid}
                onClick={() => {
                  setTeamUid(team.uid);
                  setFromLink(false);
                }}
              >
                {team.name}
              </Option>
            ))}
          </Group>
        )}
        <label className={s.protoCheck}>
          <input type="checkbox" checked={empty} onChange={(event) => setEmpty(event.target.checked)} />
          No jobs in review
        </label>
        <label className={s.protoCheck}>
          <input type="checkbox" checked={noPrimary} onChange={(event) => setNoPrimary(event.target.checked)} />
          No primary team set
        </label>
        <span className={s.protoNote}>
          Mock data only. Access: approved members see their own team&rsquo;s jobs in review; Directory Admins see all.
        </span>
      </div>

      {view === 'board' && (
        <JobBoardView
          viewer={viewer}
          jobs={jobs}
          inReviewOnly={inReviewOnly}
          onInReviewOnly={setInReviewOnly}
          onSubmit={() => setModalOpen(true)}
          highlightUid={highlightUid}
        />
      )}
      {view === 'team' && (
        <TeamJobsView
          viewer={viewer}
          team={teamFor(teamUid)}
          jobs={jobs}
          tab={tab}
          onTab={setTab}
          onSubmit={() => setModalOpen(true)}
          fromLink={fromLink}
          highlightUid={highlightUid}
        />
      )}
      {view === 'telegram' && (
        <TelegramNotice notices={notices} onOpen={(job) => openTeamReview(job.teamUid, job.uid)} />
      )}
      {(view === 'agent' || view === 'mcp') && (
        <AgentSubmitView
          key={view}
          channel={view}
          viewer={viewer}
          ignorePrimary={noPrimary}
          onSubmit={(values) => addJob(values, SOURCE_BY_VIEW[view]).uid}
          onOpenReview={(uid, jobUid) => openTeamReview(uid, jobUid)}
        />
      )}

      <SubmitJobModal
        open={modalOpen}
        teams={eligibleTeams(viewer)}
        fixedTeam={fixedTeam}
        defaultTeamUid={defaultTeamUid(viewer, noPrimary)}
        isAdmin={viewer.isAdmin}
        onClose={() => setModalOpen(false)}
        onSubmit={onFormSubmit}
      />
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.protoGroupWrap}>
      <span className={s.protoNote}>{label}</span>
      <div className={s.protoGroup}>{children}</div>
    </div>
  );
}

function Option({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={clsx(s.protoOption, active && s.protoOptionActive)}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

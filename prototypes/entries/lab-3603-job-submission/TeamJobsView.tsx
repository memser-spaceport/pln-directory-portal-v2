'use client';

import { clsx } from 'clsx';

import { Button } from '@/components/common/Button';
import { Tabs } from '@/components/common/Tabs';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import btn from '@/components/common/Button/Button.module.scss';
import hab from '@/components/common/profile/DetailsSection/components/DetailsSectionHeader/components/HeaderActionBtn/HeaderActionBtn.module.scss';

import { canSeeReview, canSubmitFor, type MockViewer } from './access';
import type { MockJob, MockTeam } from './mocks';
import { PlusIcon } from './PlusIcon';
import { RoleRow } from './RoleRow';
import s from './Lab3603.module.scss';

export type TeamTab = 'open' | 'review';

interface TeamJobsViewProps {
  viewer: MockViewer;
  team: MockTeam;
  jobs: MockJob[];
  tab: TeamTab;
  onTab: (tab: TeamTab) => void;
  onSubmit: () => void;
  /** The page opened from the mock Telegram Asks link (?jobs=in-review). */
  fromLink: boolean;
  highlightUid: string | null;
}

export function TeamJobsView({ viewer, team, jobs, tab, onTab, onSubmit, fromLink, highlightUid }: TeamJobsViewProps) {
  const teamJobs = jobs.filter((job) => job.teamUid === team.uid);
  const open = teamJobs.filter((job) => job.status === 'LIVE');
  const review = teamJobs.filter((job) => job.status === 'IN_REVIEW');
  const reviewAccess = canSeeReview(viewer, team.uid);
  const activeTab: TeamTab = reviewAccess ? tab : 'open';
  const list = activeTab === 'review' ? review : open;

  /* R10: the link never skips the access check. A signed-out visitor signs in first, and the return keeps the view. */
  if (fromLink && !viewer.signedIn) {
    return (
      <div className={s.page}>
        <DetailsSection>
          <div className={s.gate}>
            <h2 className={s.gateTitle}>Sign in to continue</h2>
            <p className={s.gateText}>After sign-in, LabOS checks your access and opens this team page.</p>
            <Button onClick={() => undefined}>Sign in</Button>
          </div>
        </DetailsSection>
        <p className={s.reviewNote}>
          Mock check: signed out. Return path keeps <code>/teams/{team.uid}?jobs=in-review</code>. No jobs in review
          load before sign-in.
        </p>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <div className={s.teamHead}>
        <span className={s.teamAvatar}>{team.initials}</span>
        <h1 className={s.teamName}>{team.name}</h1>
      </div>

      <DetailsSection>
        {/* R1 and R9. Lesson 33: the title names what stays; the switch names what changes. */}
        <DetailsSectionHeader title={reviewAccess ? 'Jobs' : `Open Jobs (${open.length})`}>
          {canSubmitFor(viewer, team.uid) && (
            <button type="button" className={clsx(btn.root, btn.medium, btn.link, btn.primary, hab.root)} onClick={onSubmit}>
              <PlusIcon size={14} />
              Submit a job
            </button>
          )}
        </DetailsSectionHeader>

        {reviewAccess && (
          <Tabs
            value={activeTab}
            onValueChange={(value) => onTab(value as TeamTab)}
            tabs={[
              { label: 'Open Jobs', value: 'open', badge: String(open.length) },
              { label: 'In review', value: 'review', badge: String(review.length) },
            ]}
            classes={{ root: s.tabs }}
          />
        )}

        {list.length === 0 ? (
          <p className={s.empty}>
            {activeTab === 'review' ? 'There are no jobs in review.' : 'There are no open jobs.'}
          </p>
        ) : (
          <div className={s.list}>
            {list.map((job) => (
              <RoleRow key={job.uid} job={job} highlight={job.uid === highlightUid} />
            ))}
          </div>
        )}
      </DetailsSection>

      {fromLink && (
        <p className={s.reviewNote}>
          {reviewAccess
            ? `Mock check: ${viewer.isAdmin ? 'Directory Admin' : `approved member of ${team.name}`}. The link opens In review.`
            : `Mock check: not an approved member of ${team.name} and not a Directory Admin. The page shows Open Jobs only, the same as the Candidates page fallback.`}
        </p>
      )}
    </div>
  );
}

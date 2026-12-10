'use client';

import { useState } from 'react';
import { clsx } from 'clsx';

import { Tabs } from '@/components/common/Tabs';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { CheckboxListItemRepresentation } from '@/components/common/filters/GenericCheckboxList/components/CheckboxListItemRepresentation/CheckboxListItemRepresentation';
import card from '@/components/page/jobs/TeamGroupCard/TeamGroupCard.module.scss';
import deals from '@/components/page/deals/DealsToolbar/DealsToolbar.module.scss';

import { canSeeReview, canSubmit, teamFor, visibleJobs, type MockViewer } from './access';
import { MOCK_TEAMS, type MockJob } from './mocks';
import { PlusIcon } from './PlusIcon';
import { RoleRow } from './RoleRow';
import s from './Lab3603.module.scss';

type CardView = 'all' | 'review';

interface JobBoardViewProps {
  viewer: MockViewer;
  jobs: MockJob[];
  inReviewOnly: boolean;
  onInReviewOnly: (next: boolean) => void;
  onSubmit: () => void;
  highlightUid: string | null;
}

export function JobBoardView({
  viewer,
  jobs,
  inReviewOnly,
  onInReviewOnly,
  onSubmit,
  highlightUid,
}: JobBoardViewProps) {
  const shown = visibleJobs(viewer, jobs);
  const live = jobs.filter((job) => job.status === 'LIVE');
  /* R7: the In review filter is for Directory Admins only. It counts every team's pending jobs. */
  // Vova follow-up: each team card has its own All jobs / In review control. State is per card.
  const [cardView, setCardView] = useState<Record<string, CardView>>({});
  const reviewAll = jobs.filter((job) => job.status === 'IN_REVIEW');
  const filterOn = viewer.isAdmin && inReviewOnly;
  const groups = MOCK_TEAMS.map((team) => ({ team, roles: shown.filter((job) => job.teamUid === team.uid) })).filter(
    (group) => group.roles.length > 0,
  );

  return (
    <div className={s.board}>
      {viewer.signedIn && (
        <aside className={s.rail}>
          {viewer.signedIn && (
            <FilterSection title="My Activity">
              <CheckboxListItemRepresentation label="Saved" count={0} checked={false} onClick={() => undefined} />
            </FilterSection>
          )}
          {viewer.isAdmin && (
            <FilterSection title="Review">
              <CheckboxListItemRepresentation
                label="In review"
                count={reviewAll.length}
                checked={inReviewOnly}
                onClick={() => onInReviewOnly(!inReviewOnly)}
              />
            </FilterSection>
          )}
        </aside>
      )}

      <section className={s.boardMain}>
        <div className={s.boardToolbar}>
          <h1 className={s.boardTitle}>
            Job Board{' '}
            <span className={s.boardCount}>
              {filterOn
                ? `(${reviewAll.length} in review)`
                : `(${live.length} roles across ${new Set(live.map((job) => job.teamUid)).size} teams)`}
            </span>
          </h1>
          {canSubmit(viewer) && (
            <button type="button" className={deals.submitButton} onClick={onSubmit}>
              <PlusIcon className={deals.submitIcon} />
              Submit a job
            </button>
          )}
        </div>

        {filterOn ? (
          reviewAll.length === 0 ? (
            <EmptyState
              title="No jobs in review"
              description="New submissions show here until the PL team reviews them."
            />
          ) : (
            <div className={clsx(card.card, s.reviewList)}>
              {reviewAll.map((job) => (
                <RoleRow
                  key={job.uid}
                  job={job}
                  teamName={teamFor(job.teamUid).name}
                  highlight={job.uid === highlightUid}
                />
              ))}
            </div>
          )
        ) : (
          <div className={s.groupList}>
            {groups.map(({ team, roles }) => {
              const openCount = roles.filter((job) => job.status === 'LIVE').length;
              // The control shows only on cards where the viewer may see jobs in review (R8, R11).
              const reviewAccess = canSeeReview(viewer, team.uid);
              const review = roles.filter((job) => job.status === 'IN_REVIEW');
              const current: CardView = reviewAccess ? (cardView[team.uid] ?? 'all') : 'all';
              const list = current === 'review' ? review : roles;
              return (
                <article key={team.uid} className={card.card} data-team={team.uid}>
                  <header className={card.header}>
                    <div className={card.avatar}>
                      <span className={card.avatarInitials}>{team.initials}</span>
                    </div>
                    <div className={card.headerMain}>
                      <div className={card.nameRow}>
                        <h3 className={card.teamName}>{team.name}</h3>
                      </div>
                    </div>
                    <div className={card.countBlock}>
                      <div className={card.countNumber}>{openCount}</div>
                      <div className={card.countLabel}>{openCount === 1 ? 'open role' : 'open roles'}</div>
                    </div>
                  </header>
                  {reviewAccess && (
                    <Tabs
                      variant="pill"
                      value={current}
                      onValueChange={(value) => setCardView((prev) => ({ ...prev, [team.uid]: value as CardView }))}
                      tabs={[
                        { label: 'All jobs', value: 'all', badge: String(roles.length) },
                        { label: 'In review', value: 'review', badge: String(review.length) },
                      ]}
                      classes={{ root: s.cardTabs }}
                    />
                  )}
                  {list.length === 0 ? (
                    <p className={s.cardEmpty}>There are no jobs in review for this team.</p>
                  ) : (
                    <ul className={card.roleList}>
                      {list.map((job) => (
                        <li key={job.uid} className={s.plainItem}>
                          <RoleRow job={job} highlight={job.uid === highlightUid} />
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

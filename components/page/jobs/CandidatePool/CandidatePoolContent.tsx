'use client';

import { useMemo, useState } from 'react';

import { AppliedFilterChips, type AppliedChip } from '@/components/common/filters/AppliedFilterChips';
import { SortDropdown } from '@/components/common/filters/SortDropdown/SortDropdown';
import { toast } from '@/components/core/ToastContainer';
import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';
import { encodeFilterValues } from '@/services/filters/encodeFilterValues';
import { jobSearchStatusDisplayLabel } from '@/services/jobs/job-board-viewer';
import {
  POOL_FILTER_PARAMS,
  POOL_SORT_OPTIONS,
  candidateProfileHref,
  cvFilterLabel,
  filterPool,
  readPoolQuery,
  roleKeywords,
  type CandidatePoolSort,
} from '@/services/jobs/candidate-pool.logic';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';
import { useReachOutToCandidate } from '@/services/jobs/hooks/useCandidatePool';

import { CandidateCvModal } from './CandidateCvModal';
import { CandidatePoolMobileFilters } from './CandidatePoolMobileFilters';
import { CandidateRow } from './CandidateRow';
import { ReachOutModal } from './ReachOutModal';
import { useCvFilterTracking } from './useCvFilterTracking';
import type { CandidatePoolLeadTeam } from '@/schema/candidate-pool';
import s from './CandidatePoolContent.module.scss';

export function CandidatePoolContent({
  candidates,
  leadTeams,
}: {
  candidates: CandidatePoolItem[];
  leadTeams: CandidatePoolLeadTeam[];
}) {
  const params = useCandidatePoolFilterStore((state) => state.params);
  const setParam = useCandidatePoolFilterStore((state) => state.setParam);
  const query = readPoolQuery(params);
  const shown = useMemo(() => filterPool(candidates, query), [candidates, query]);
  const [cvId, setCvId] = useState<string | null>(null);
  const [reachOut, setReachOut] = useState<CandidatePoolItem | null>(null);
  const reachOutMutation = useReachOutToCandidate();
  const analytics = useJobsAnalytics();
  const { onCvChanged, clearAll } = useCvFilterTracking(candidates);

  const chips: AppliedChip[] = [];
  if (query.q) chips.push({ id: 'q', label: `“${query.q}”`, onRemove: () => setParam('q', undefined) });
  for (const key of POOL_FILTER_PARAMS) {
    if (key === 'q') continue;
    const values = decodeFilterValues(params.get(key));
    for (const value of values) {
      const label =
        key === 'status'
          ? jobSearchStatusDisplayLabel(value)
          : key === 'cv'
            ? cvFilterLabel(value)
            : key === 'role'
              ? `Fits ${value}`
              : value;
      chips.push({
        id: `${key}:${value}`,
        label,
        onRemove: () => {
          const next = values.filter((item) => item !== value);
          setParam(key, next.length ? encodeFilterValues(next) : undefined);
          if (key === 'cv') onCvChanged(values);
        },
      });
    }
  }

  const keywords = [...new Set(query.roles.flatMap((role) => roleKeywords(role)))];
  const filtered = chips.length > 0;

  const send = (candidate: CandidatePoolItem, message: string) => {
    reachOutMutation.mutate(
      { memberUid: candidate.uid, message },
      {
        onSuccess: () => {
          analytics.onJobCandidatesPoolReachOutSent({ member_uid: candidate.uid });
          setReachOut(null);
          toast.success(`Message sent to ${candidate.name.split(' ')[0]}.`);
        },
        onError: () => toast.error('The message could not be sent.'),
      },
    );
  };

  return (
    <div className={s.root}>
      <div className={s.mobileHeader}>
        <h1 className={s.title}>Candidates</h1>
        <CandidatePoolMobileFilters candidates={candidates} leadTeams={leadTeams} />
      </div>
      <div className={s.toolbar}>
        <h1 className={s.title}>
          Candidates <span className={s.titleCount}>({shown.length} candidates)</span>
        </h1>
        <SortDropdown
          options={POOL_SORT_OPTIONS}
          currentSort={query.sort}
          sortByLabel="Sort by:"
          onSortChange={(value) => setParam('sort', value === 'complete' ? undefined : (value as CandidatePoolSort))}
        />
      </div>
      <div className={s.list}>
        <p className={s.context}>
          <InfoIcon />
          <span>
            Job seekers from outside the PL network. Each person created a job profile and is open to hearing from
            network teams.
          </span>
        </p>
        <AppliedFilterChips chips={chips} onClearAll={clearAll} />
        {keywords.length > 0 && (
          <p className={s.roleKeywords}>
            Showing profiles or CVs that mention{' '}
            {keywords.map((keyword, index) => (
              <span key={keyword}>
                {index > 0 && (index === keywords.length - 1 ? ' or ' : ', ')}
                <strong>{keyword}</strong>
              </span>
            ))}
          </p>
        )}
        {shown.some((candidate) => candidate.aiSummary) && (
          <p className={s.aiNote}>Summaries are written by AI from CVs and bios.</p>
        )}
        {shown.length === 0 ? (
          <div className={s.empty}>
            <span className={s.emptyTitle}>{filtered ? 'No candidates found' : 'No candidates yet'}</span>
            {filtered && (
              <span className={s.emptyText}>
                Try a different search or{' '}
                <button type="button" className={s.emptyLink} onClick={clearAll}>
                  clear the filters
                </button>
                .
              </span>
            )}
          </div>
        ) : (
          <div className={s.rows}>
            {shown.map((candidate) => (
              <CandidateRow
                key={candidate.uid}
                candidate={candidate}
                profileHref={candidateProfileHref(params, candidate.uid)}
                onCv={
                  candidate.hasCv
                    ? () => {
                        analytics.onJobCandidatesPoolCvOpened({ member_uid: candidate.uid });
                        setCvId(candidate.uid);
                      }
                    : null
                }
                onReachOut={() => setReachOut(candidate)}
              />
            ))}
          </div>
        )}
      </div>
      <CandidateCvModal
        people={shown.filter((candidate) => candidate.hasCv)}
        openId={cvId}
        onOpen={setCvId}
        onClose={() => setCvId(null)}
        onReachOut={setReachOut}
        onAskAgent={(candidate) => {
          setCvId(null);
          setParam('open', candidate.uid);
        }}
        steppingEnabled={!reachOut}
      />
      <ReachOutModal
        candidate={reachOut}
        pending={reachOutMutation.isPending}
        onClose={() => setReachOut(null)}
        onSend={send}
      />
    </div>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={s.contextIcon}>
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7.25V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="5" r="0.875" fill="currentColor" />
    </svg>
  );
}

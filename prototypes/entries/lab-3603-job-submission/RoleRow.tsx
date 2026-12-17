'use client';

import { clsx } from 'clsx';

import { Badge } from '@/components/common/Badge';
/* The job board row's own classes (copy-simplify of ReferRoleRow: no apply, refer or menu). */
import row from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/ReferRoleRow.module.scss';

import type { MockJob } from './mocks';
import s from './Lab3603.module.scss';

interface RoleRowProps {
  job: MockJob;
  /** The board's In review list names the team on each row. */
  teamName?: string;
  highlight?: boolean;
}

export function RoleRow({ job, teamName, highlight }: RoleRowProps) {
  const meta = [teamName, job.category, job.seniority, job.workMode, job.location].filter(Boolean).join(' · ');
  return (
    <div className={clsx(row.root, row.row, highlight && s.rowHighlight)} data-job={job.uid}>
      <div className={row.body}>
        <div className={row.titleRow}>
          <span className={row.title}>{job.title}</span>
        </div>
        <span className={row.meta}>{meta}</span>
      </div>
      <div className={clsx(row.right, row.actions)}>
        <span className={row.relative}>{job.postedLabel}</span>
        {/* Same badge and variant as lab-2427's ReferRoleRow for a non-LIVE listing. */}
        {job.status === 'IN_REVIEW' && <Badge variant="warning">In review</Badge>}
      </div>
    </div>
  );
}

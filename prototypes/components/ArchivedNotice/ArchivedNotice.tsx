import { Badge } from '@/components/common/Badge';
import { ARCHIVE_GRACE_DAYS, formatArchiveDate } from '@/prototypes/archive-shared';
import s from './ArchivedNotice.module.scss';

type Props = {
  deleteAfter: string;
};

/** Strip under the prototype banner on an archived prototype's page. */
export function ArchivedNotice({ deleteAfter }: Props) {
  return (
    <div className={s.notice} role="note">
      <div className={s.content}>
        <Badge variant="warning">Archived</Badge>
        <p className={s.text}>
          Not in work. Each open keeps it {ARCHIVE_GRACE_DAYS} more days. If nobody opens it, it is deleted after{' '}
          <strong>{formatArchiveDate(deleteAfter)}</strong>.
        </p>
      </div>
    </div>
  );
}

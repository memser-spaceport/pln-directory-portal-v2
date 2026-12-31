import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import Link from 'next/link';
import { clsx } from 'clsx';
import Skeleton from 'react-loading-skeleton';

import { CollectionEntry as Entry } from '../../../../types';

import s from './CollectionEntry.module.scss';

interface Props {
  entry: Entry;
}

export function CollectionEntry(props: Props) {
  const { entry } = props;

  return (
    <Link prefetch={false} href={entry.href} className={s.root}>
      <SmallPhoto
        size={32}
        src={entry.image}
        alt=""
        width={32}
        height={32}
        className={clsx(s.image, entry.isSquare && s.square)}
      />
      <span className={s.text}>
        <span className={s.name}>{entry.name}</span>
        <span className={s.subline}>{entry.subline}</span>
      </span>
    </Link>
  );
}

/** A row's own boxes, held while the preview loads. The avatar matches a team logo or a member photo. */
export function CollectionEntrySkeleton(props: { isSquare?: boolean }) {
  const { isSquare } = props;

  return (
    <div className={clsx(s.root, s.placeholder)} aria-hidden="true">
      <Skeleton
        width={32}
        height={32}
        circle={!isSquare}
        borderRadius={isSquare ? 8 : undefined}
        containerClassName={s.imageSkeleton}
      />
      <span className={s.text}>
        <Skeleton width="62%" height={14} containerClassName={s.nameSkeleton} />
        <Skeleton width="40%" height={12} containerClassName={s.sublineSkeleton} />
      </span>
    </div>
  );
}

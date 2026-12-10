import Link from 'next/link';
import { clsx } from 'clsx';

import { CollectionEntry as Entry } from '../../../../types';

import s from './CollectionEntry.module.scss';

interface Props {
  entry: Entry;
}

export function CollectionEntry(props: Props) {
  const { entry } = props;

  return (
    <Link prefetch={false} href={entry.href} className={s.root}>
      <img src={entry.image} alt="" width={32} height={32} className={clsx(s.image, entry.isSquare && s.square)} />
      <span className={s.text}>
        <span className={s.name}>{entry.name}</span>
        <span className={s.subline}>{entry.subline}</span>
      </span>
    </Link>
  );
}

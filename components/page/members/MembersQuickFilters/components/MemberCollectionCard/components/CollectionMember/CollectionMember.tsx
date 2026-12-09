import Link from 'next/link';

import { PAGE_ROUTES } from '@/utils/constants';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';

import { PreviewMember } from '../../../../types';

import s from './CollectionMember.module.scss';

interface Props {
  member: PreviewMember;
}

export function CollectionMember(props: Props) {
  const { member } = props;

  const defaultAvatar = useDefaultAvatar(member.name);

  return (
    <Link prefetch={false} href={`${PAGE_ROUTES.MEMBERS}/${member.id}`} className={s.root}>
      <img src={member.image ?? defaultAvatar} alt="" width={32} height={32} className={s.image} />
      <span className={s.text}>
        <span className={s.name}>{member.name}</span>
        <span className={s.subline}>{member.subline}</span>
      </span>
    </Link>
  );
}

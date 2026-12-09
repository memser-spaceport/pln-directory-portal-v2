import s from './AllMembersHeading.module.scss';

interface Props {
  total: number | undefined;
}

export function AllMembersHeading(props: Props) {
  const { total } = props;

  return <h2 className={s.title}>All members {total !== undefined && <span className={s.count}>{total}</span>}</h2>;
}

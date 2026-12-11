import s from './AllHeading.module.scss';

interface Props {
  /** "All members", "All teams". */
  title: string;
  total: number | undefined;
}

export function AllHeading(props: Props) {
  const { title, total } = props;

  return (
    <h2 className={s.title}>
      {title} {total !== undefined && <span className={s.count}>{total}</span>}
    </h2>
  );
}

import { MembersFilterScope } from '../../../types';
import { MEMBERS_FILTER_SCOPE_LABELS } from '../../../constants';

import s from './FilterScopeNote.module.scss';

interface Props {
  scope: MembersFilterScope;
}

export function FilterScopeNote(props: Props) {
  const { scope } = props;

  if (scope === 'all') {
    return null;
  }

  return (
    <p className={s.root}>
      Filters for <strong className={s.collection}>{MEMBERS_FILTER_SCOPE_LABELS[scope]}</strong>
    </p>
  );
}

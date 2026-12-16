import { useEffect, useRef } from 'react';
import { clsx } from 'clsx';

import { useFilterStore } from '@/services/members/store';
import { useMemberAnalytics } from '@/analytics/members.analytics';
import { GenericFilterToggle } from '@/components/common/filters/GenericFilterToggle';

import s from '../../../../MembersFilter.module.scss';

export function PortCoFounderToggle() {
  const analytics = useMemberAnalytics();
  const visibleTracked = useRef(false);

  useEffect(() => {
    if (!visibleTracked.current) {
      visibleTracked.current = true;
      analytics.onPortCoFounderFilterVisible({ page: 'Members' });
    }
  }, [analytics]);

  return (
    <GenericFilterToggle
      label="Show PortCo founders"
      paramKey="isPortCoFounder"
      filterStore={useFilterStore}
      className={clsx(s.Label, s.toggle)}
      onChange={(checked) => analytics.onPortCoFounderFilterToggled({ page: 'Members', value: checked })}
    />
  );
}

import { useAffinityAccess } from '@/services/access-control/hooks/useAffinityAccess';
import { FilterSection } from '@/components/common/filters/FilterSection';

import { PortCoFounderToggle } from './components/PortCoFounderToggle';

export function PortCoSection() {
  const { hasAccess } = useAffinityAccess();

  if (!hasAccess) {
    return null;
  }

  return (
    <FilterSection title="Portfolio">
      <PortCoFounderToggle />
    </FilterSection>
  );
}

import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';
import { useFilterStore } from '@/services/members/store';
import { useOfficeHoursAccess } from '@/services/access-control/hooks/useOfficeHoursAccess';
import { CalendarIcon } from '@/components/icons';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { FiltersPanelToggle } from '@/components/core/FiltersPanelToggle';

interface Props {
  onClearTopicsSearch: (shouldClear: boolean) => void;
}

export function OfficeHoursSection(props: Props) {
  const { onClearTopicsSearch } = props;

  const { setParam } = useFilterStore();
  const { canViewDemand: canViewOfficeHours } = useOfficeHoursAccess();

  if (!canViewOfficeHours) {
    return null;
  }

  // Office Hours on its own means every member with office hours, so it clears the topics.
  const handleChange = (checked: boolean) => {
    if (checked) {
      setParam(TOPICS_FILTER_PARAM_KEY, undefined);
    }
    onClearTopicsSearch(checked);
  };

  return (
    <FilterSection
      title="Office Hours"
      titleIcon={<CalendarIcon color="#1B4DFF" />}
      description="OH are short 1:1 calls to connect about topics of interest or help others with your expertise."
    >
      <FiltersPanelToggle
        label={
          <>
            Show all members with <br /> office hours
          </>
        }
        paramKey={OFFICE_HOURS_FILTER_PARAM_KEY}
        onChange={handleChange}
      />
    </FilterSection>
  );
}

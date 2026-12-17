import { useFilterStore } from '@/services/members/store';
import { useGetResearchFocusAreas } from '@/services/members/hooks/useGetResearchFocusAreas';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';

import { RESEARCH_FOCUS_AREAS_PARAM } from '../../../constants';

export function ResearchFocusAreaSection() {
  const { params } = useFilterStore();
  const { data = [] } = useGetResearchFocusAreas();

  // A selected area stays shown even when it has no results left, so it can be cleared.
  if (data.length === 0 && !params.get(RESEARCH_FOCUS_AREAS_PARAM)) {
    return null;
  }

  return (
    <FilterSection title="Team focus area" description="Researchers on a Research team in the area.">
      <GenericCheckboxList
        paramKey={RESEARCH_FOCUS_AREAS_PARAM}
        filterStore={useFilterStore}
        useGetDataHook={useGetResearchFocusAreas}
        defaultItemsToShow={6}
        hideSearch
      />
    </FilterSection>
  );
}

'use client';

import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { SearchInput } from '@/components/common/filters/SearchInput';
import type { ContributorFilterKey, ContributorOption, ContributorsTab } from '@/services/events/contributors';
import { useContributorsFilterStore } from '@/services/events/contributors-filters.store';
import { focusAreaName } from '@/services/events/focus-areas';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';

import s from './ContributorsPage.module.scss';

type ListKey = Exclude<ContributorFilterKey, 'search'>;

const SECTIONS: { key: ListKey; title: string; label?: (option: ContributorOption) => string }[] = [
  { key: 'role', title: 'Contributed as' },
  { key: 'focus', title: 'Focus area', label: (option) => focusAreaName(option.value) },
  { key: 'region', title: 'Region' },
];

/**
 * The Event contributors rail (LAB-3646): search heads it in a title-less section, as on Members, then Contributed as,
 * Focus area and Region with their counts over the tab's whole list; one with no options is left out. The desktop rail and
 * the phone sheet are this.
 */
export function ContributorsRail({
  tab,
  search,
  options,
  filterCount,
  onSearch,
  onChange,
  onClear,
  onClose,
}: {
  tab: ContributorsTab;
  search: string;
  options: Record<ListKey, ContributorOption[]>;
  filterCount: number;
  onSearch: (value: string) => void;
  /** A list filter changed, with how many values it now holds. */
  onChange: (key: ListKey, count: number) => void;
  onClear: () => void;
  onClose?: () => void;
}) {
  return (
    <FiltersSidePanel onClose={onClose} clearParams={onClear} appliedFiltersCount={filterCount}>
      <FilterSection>
        <SearchInput
          value={search}
          onChange={onSearch}
          placeholder={tab === 'people' ? 'Name, team or city' : 'Team or city'}
          className={s.railSearch}
        />
      </FilterSection>
      {SECTIONS.filter(({ key }) => options[key].length > 0).map(({ key, title, label }) => (
        <FilterSection key={key} title={title}>
          <GenericCheckboxList
            paramKey={key}
            hideSearch
            filterStore={useContributorsFilterStore}
            useGetDataHook={createFilterGetter(options[key], label ? { formatLabel: label } : undefined)}
            defaultItemsToShow={10}
            onChange={(_, values) => onChange(key, values.length)}
          />
        </FilterSection>
      ))}
    </FiltersSidePanel>
  );
}

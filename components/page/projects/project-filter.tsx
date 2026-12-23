'use client';

import useUpdateQueryParams from '../../../hooks/useUpdateQueryParams';
import { useRouter } from 'next/navigation';
import { Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import useClickedOutside from '../../../hooks/useClickedOutside';
import { getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import { getProjectFilterCount, getProjectStatusFromQuery, INACTIVE_PROJECTS_QUERY } from '@/utils/projects.utils';
import Toggle from '@/components/ui/toogle';
import { Autocomplete } from '@/components/ui/autocomplete';
import { searchTeamsByName } from '@/services/teams.service';
import { DEFAULT_PROJECT_TAGS, EVENTS, PAGE_ROUTES, URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { ProjectFocusAreaFilter } from '@/components/page/projects/ProjectFocusAreaFilter';
import { useDebounce } from '@/hooks/useDebounce';
import { useProjectAnalytics } from '@/analytics/project.analytics';
import TagContainer from '@/components/ui/tag-container';
import { FiltersSearch } from '@/components/page/projects/FiltersSearch';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { requestListUrl, useRequestedSearchParams } from '@/services/filters/listUrlRequest';
import { IFocusArea } from '@/types/shared.types';
import s from './project-filter.module.scss';

/** What the filter sheet's own footer does with the panel inside it (LAB-3653 review). */
export interface ProjectFilterActions {
  /** The panel's Clear: clears every filter, with its URL push and analytics. */
  clearAll: () => void;
  /** The panel's View: the show-results event, then closes the sheet. */
  showResults: () => void;
}

const ProjectFilter = (props: any) => {
  // In the phone filter sheet, which has its own footer and scroller: no footer or scroller of the panel's own.
  const inSheet: boolean = !!props?.inSheet;
  const actionsRef: Ref<ProjectFilterActions> | undefined = props?.actionsRef;
  //props
  const userInfo = props?.userInfo;
  const serverSearchParams = props?.searchParams;
  // The URL of the pick still loading, if any: ticks show it, and the next pick builds on it (LAB-3651).
  const searchParams = useRequestedSearchParams(PAGE_ROUTES.PROJECTS, serverSearchParams);
  const focusAreas = useRequestedFocusAreas(props?.focusAreas, searchParams, serverSearchParams);
  //variables
  const { updateQueryParams } = useUpdateQueryParams();
  const apliedFiltersCount = getProjectFilterCount(searchParams);
  const isRaisingFund = searchParams['funding'] ?? false;
  const isRecent = searchParams['isRecent'] ?? false;
  const isInactive = getProjectStatusFromQuery(searchParams) === 'INACTIVE';
  const teamId = searchParams['team'] ?? '';
  const router = useRouter();
  const projectTeamRef = useRef<HTMLInputElement>(null);
  const projectPaneRef = useRef<HTMLDivElement>(null);
  const analytics = useProjectAnalytics();

  const tagsFilters = DEFAULT_PROJECT_TAGS.map((tag) => {
    return {
      value: tag.label,
      selected: searchParams['tags']?.split(',').includes(tag.label) ?? false,
      disabled: !props?.filters?.tags?.some((filterTag: any) => filterTag.value === tag.label),
    };
  });

  //state
  const [searchResult, setSearchResult] = useState<any[]>(props?.initialTeams ?? []);
  const selectedTeam = props?.selectedTeam;
  const [searchText, setSearchText] = useState(selectedTeam?.label);
  const [isTeamActive, setIsTeamActive] = useState(false);
  const debouncedSearchText = useDebounce(searchText, 300);

  //methods
  useClickedOutside({ callback: () => setIsTeamActive(false), ref: projectPaneRef });

  const onShowClickHandler = () => {
    analytics.onProjectShowFilterResultClicked(getAnalyticsUserInfo(userInfo));
    document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: false }));
  };

  const onClearAllClicked = () => {
    if (apliedFiltersCount > 0) {
      setSearchText('');
      const current = new URLSearchParams(Object.entries(searchParams));
      const pathname = window?.location?.pathname;
      const clearQuery = ['team', 'funding', 'focusAreas', 'isRecent', 'status', 'tags', 'searchBy'];
      clearQuery.forEach((query) => {
        if (current.has(query)) {
          triggerLoader(true);
          current.delete(query);
        }
      });
      const search = current.toString();
      const query = search ? `?${search}` : '';
      analytics.onProjectFilterCleared(getAnalyticsUserInfo(userInfo));
      router.push(`${pathname}/${query}`);
      router.refresh();
      requestListUrl(pathname, search);
    }
  };

  const onToggleClicked = () => {
    triggerLoader(true);
    if (!isRaisingFund) {
      updateQueryParams('funding', 'true', searchParams);
      analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), {
        raisingFunds: true,
      });
    } else {
      updateQueryParams('funding', '', searchParams);
      analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), {
        raisingFunds: false,
      });
    }
  };

  const onRecentToggleClicked = () => {
    triggerLoader(true);
    if (!isRecent) {
      updateQueryParams('isRecent', 'true', searchParams);
      analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), {
        isRecent: true,
      });
    } else {
      updateQueryParams('isRecent', '', searchParams);
      analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), {
        isRecent: false,
      });
    }
  };

  const onInactiveToggleClicked = () => {
    triggerLoader(true);
    updateQueryParams('status', isInactive ? '' : INACTIVE_PROJECTS_QUERY, searchParams);
    analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), { isInactive: !isInactive });
  };

  const onTeamSelected = (team: any) => {
    // setSelectedOption(team);
    setSearchText(team?.label);

    if (team.value !== searchParams['team']) {
      triggerLoader(true);
    }

    if (team?.value) {
      updateQueryParams('team', team.value, searchParams);
      analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), {
        teamName: team?.label,
      });
    } else {
      updateQueryParams('team', '', searchParams);
    }
    setIsTeamActive(false);
  };

  const onAutocompleteBlur = () => {
    // if(selectedTeam?.label) {
    // setSearchText(selectedTeam.label);
    // }
  };

  const findTeamsByName = async (searchTerm: string) => {
    try {
      const results = await searchTeamsByName(searchTerm);
      setSearchResult(results);
    } catch (error) {
      console.error(error);
    }
  };

  const onTogglePane = (isActive: boolean) => {
    setIsTeamActive(isActive);
  };

  useEffect(() => {
    if (isTeamActive) {
      findTeamsByName(debouncedSearchText);
    }
  }, [debouncedSearchText]);

  const onClear = () => {
    setSearchText('');
    updateQueryParams('team', '', searchParams);
    findTeamsByName('');
  };

  const onTagClickHandler = (key: string, value: string, isSelected: boolean) => {
    triggerLoader(true);
    const tags = searchParams['tags'] ? searchParams['tags'].split(',') : [];
    if (!isSelected) {
      tags.push(value);
    } else {
      const index = tags.indexOf(value);
      if (index > -1) {
        tags.splice(index, 1);
      }
    }

    if (tags.length === 0) {
      updateQueryParams('tags', '', searchParams);
    } else {
      updateQueryParams('tags', tags, searchParams);
    }
    analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), {
      tags: tags,
    });
  };

  useEffect(() => {
    setSearchText(selectedTeam?.label);
    // The server's params, not the requested ones: the team's label comes with the server's render.
  }, [router, serverSearchParams]);

  useImperativeHandle(actionsRef, () => ({ clearAll: onClearAllClicked, showResults: onShowClickHandler }));

  return (
    <FiltersSidePanel
      onClose={onShowClickHandler}
      clearParams={onClearAllClicked}
      appliedFiltersCount={apliedFiltersCount}
      bodyClassName={clsx(s.body, inSheet && s.sheetBody)}
      applyLabel="View"
      hideFooter={inSheet}
    >
      <FiltersSearch searchParams={searchParams} userInfo={userInfo} />
      <div className={s.raisingFund}>
        <div className={s.raisingFundWrapper}>
          <h3 className={s.raisingFundTitle}>New Projects</h3>
        </div>
        <div>
          <Toggle height="16px" width="28px" callback={onRecentToggleClicked} isChecked={!!isRecent} />
        </div>
      </div>
      <div className={s.raisingFund}>
        <div className={s.raisingFundWrapper}>
          <h3 className={s.raisingFundTitle}>Inactive projects only</h3>
        </div>
        <div>
          <Toggle height="16px" width="28px" callback={onInactiveToggleClicked} isChecked={isInactive} />
        </div>
      </div>
      {focusAreas && (
        <ProjectFocusAreaFilter focusAreas={focusAreas} searchParams={searchParams} />
      )}
      <div className={s.divider}></div>
      <div className={s.raisingFund}>
        <div className={s.raisingFundWrapper}>
          <img src="/icons/raising-fund-indicator.svg" alt="fund-icon" />
          <h3 className={s.raisingFundTitle}>Projects Raising Funds</h3>
        </div>
        <div>
          <Toggle height="16px" width="28px" callback={onToggleClicked} isChecked={!!isRaisingFund} />
        </div>
      </div>
      <div className={s.divider}></div>
      <div className={s.maintainer}>
        Maintained By
        <Autocomplete
          selectedOption={selectedTeam}
          callback={onTeamSelected}
          isPaneActive={isTeamActive}
          inputRef={projectTeamRef}
          searchResult={searchResult}
          searchText={searchText}
          onTextChange={(text: string) => {
            setIsTeamActive(true);
            setSearchText(text);
          }}
          placeholder="Select Team"
          iconUrl="/icons/team-default-profile.svg"
          setIsPaneActive={onTogglePane}
          onInputBlur={onAutocompleteBlur}
          paneRef={projectPaneRef}
          onClear={onClear}
          isClear={searchText || selectedTeam?.logo ? true : false}
        />
      </div>
      <div>
        <TagContainer
          page={PAGE_ROUTES.PROJECTS}
          label="Tags"
          isUserLoggedIn={userInfo}
          name="tags"
          items={tagsFilters ?? []}
          onTagClickHandler={onTagClickHandler}
          initialCount={10}
          userInfo={userInfo}
        />
      </div>
    </FiltersSidePanel>
  );
};

/**
 * The focus areas to show ticked: the server picks them from its URL, so while a pick loads they are picked the same way
 * from the requested URL (LAB-3651).
 */
function useRequestedFocusAreas(
  focusAreas: { rawData: IFocusArea[]; selectedFocusAreas: IFocusArea[] } | undefined,
  searchParams: any,
  serverSearchParams: any,
) {
  const requested: string | undefined = searchParams?.focusAreas;
  const isRequested = searchParams !== serverSearchParams;

  return useMemo(() => {
    if (!focusAreas || !isRequested) return focusAreas;
    const titles = requested ? requested.split(URL_QUERY_VALUE_SEPARATOR) : [];
    return { ...focusAreas, selectedFocusAreas: focusAreas.rawData.filter((area) => titles.includes(area.title)) };
  }, [focusAreas, isRequested, requested]);
}

export default ProjectFilter;

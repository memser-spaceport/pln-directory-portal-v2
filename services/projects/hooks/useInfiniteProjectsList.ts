import { useEffect } from 'react';
import { toast } from '@/components/core/ToastContainer';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ITEMS_PER_PAGE, TOAST_MESSAGES } from '@/utils/constants';
import { getProjectSelectOptions, getProjectsFiltersFromQuery } from '@/utils/projects.utils';
import { getAllProjects } from '@/app/actions/projects.actions';
import { ProjectsQueryKeys } from '@/services/projects/constants';
import { IFormatedTeamProject } from '@/types/teams.types';
import { ProjectsListQueryParams } from '@/services/projects/types';

async function infiniteFetcher(searchParams: ProjectsListQueryParams['searchParams'], page: number) {
  const filterFromQuery = getProjectsFiltersFromQuery(searchParams);
  const selectOpitons = getProjectSelectOptions(filterFromQuery);

  const projectsResponse = await getAllProjects(
    {
      ...selectOpitons,
      isDeleted: false,
      select:
        'uid,name,tags,tagline,logo.url,description,lookingForFunding,maintainingTeam.name,maintainingTeam.logo.url',
    },
    page,
    ITEMS_PER_PAGE,
  );

  return { items: projectsResponse?.data?.formattedData, total: projectsResponse?.data?.totalProjects };
}

type QueryData = {
  total?: number;
  items?: IFormatedTeamProject;
};

export function useInfiniteProjectsList(
  queryParams: ProjectsListQueryParams,
  {
    initialData,
  }: {
    initialData: QueryData;
  },
) {
  const {
    isRefetching,
    data,
    error,
    isError,
    fetchNextPage,
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    status,
    refetch,
  } = useInfiniteQuery({
    queryKey: [ProjectsQueryKeys.GET_PROJECTS_LIST, queryParams.searchParams],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      return infiniteFetcher(queryParams.searchParams, pageParam);
    },
    getNextPageParam: (data, allPages, lastPageParam) => {
      return data.items.length < ITEMS_PER_PAGE ? undefined : lastPageParam + 1;
    },
    // Page 1 is the server's render for these params (LAB-3659): fresh when it arrives, so neither mounting nor a new
    // key fetches it again. The browser fetches only the next pages, on scroll. The key is hashed by value, so the new
    // `searchParams` object of every server render is the same query.
    initialData: {
      pages: [{ items: initialData.items, total: initialData.total }],
      pageParams: [1],
    },
    // `initialData` only seeds a new query, so a cached one would ignore the server's newer render (a deleted project
    // still listed after the redirect back). Dropping the list once nothing shows it makes every mount, and every
    // server render (the server's QueryClient is shared by the process), start from the server's page 1.
    gcTime: 0,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isError && error) {
      toast.error(TOAST_MESSAGES.SOMETHING_WENT_WRONG);
    }
  }, [error, isError]);

  const items: IFormatedTeamProject[] = data?.pages?.flatMap((page) => page.items) ?? [];

  return {
    data: items,
    error,
    fetchNextPage,
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    status,
    refetch,
    isRefetching,
  };
}

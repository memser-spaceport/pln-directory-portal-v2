import { getCookiesFromHeaders } from '@/utils/next-helpers';
import styles from './page.module.scss';
import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';
import Error from '@/components/core/error';
import { INITIAL_ITEMS_PER_PAGE } from '@/utils/constants';
import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';
import { getMemberListForQuery } from '@/app/actions/members.actions';
import qs from 'qs';
import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';
import MembersToolbar from '@/components/page/members/members-toolbar';
import { MEMBERS_SEARCH_QS_OPTIONS } from '@/services/members/constants';
import { toMembersApiSort } from '@/services/members/utils/toMembersApiSort';
import { BrowseAllLink } from '@/components/page/browse/BrowseIndexPage';
import { MembersContentLoader } from '@/components/page/members/MembersContentLoader';

async function Page(props: { searchParams: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams;
  const { userInfo } = await getCookiesFromHeaders();
  const parsedUserDetails: IUserInfo = userInfo;

  // Taken before `getPageData`, which adds `hasOfficeHours` to `searchParams` when topics are set.
  const urlParams = { ...searchParams };
  const { members, isError, totalMembers = 0, isLoggedIn } = await getPageData(searchParams);

  if (isError || !members) {
    return <Error />;
  }

  return (
    <div className={styles.members__right__content}>
      <MembersContentLoader listSearchParams={urlParams}>
        <div className={styles.members__right__toolbar}>
          <MembersToolbar searchParams={urlParams} totalMembers={totalMembers} userInfo={parsedUserDetails} />
        </div>
        <div className={styles.members__right__membersList} style={{ flex: 1 }}>
          <MemberInfiniteList
            isUserLoggedIn={isLoggedIn}
            members={members}
            totalItems={totalMembers}
            userInfo={parsedUserDetails}
            searchParams={searchParams}
          />
        </div>
      </MembersContentLoader>
      {/* The list shows 50 members to a crawler; the index links every one (LAB-3093). */}
      <BrowseAllLink kind="members" />
    </div>
  );
}

const getPageData = async (searchParams: Record<string, string>) => {
  let members: IMember[] = [];
  let isError = false;
  let totalMembers = 0;

  if (!!searchParams[TOPICS_FILTER_PARAM_KEY]) {
    searchParams[OFFICE_HOURS_FILTER_PARAM_KEY] = 'true';
  }

  try {
    const { isLoggedIn, authToken } = await getCookiesFromHeaders();

    const invType = searchParams.investorType?.split('|') || [];

    if (invType.length > 0) {
      invType.push('ANGEL_AND_FUND');
    }

    // When any investor type is selected, set isInvestor to true
    const isInvestor = invType.length > 0 ? 'true' : searchParams.isInvestor;

    const query = qs.stringify(
      {
        ...searchParams,
        isInvestor,
        roles: searchParams.roles?.split('|'),
        researchFocusAreas: searchParams.researchFocusAreas?.split('|'),
        topics: searchParams.topics?.split('|') || '',
        investorType: invType,
        sort: toMembersApiSort(searchParams.sort),
      },
      MEMBERS_SEARCH_QS_OPTIONS,
    );

    const memberList = await getMemberListForQuery(query, 1, INITIAL_ITEMS_PER_PAGE, authToken);

    if (memberList?.isError) {
      return { isError: true, error: memberList?.error };
    }

    members = memberList?.items;
    totalMembers = memberList?.total;

    return { isError, members, totalMembers, isLoggedIn };
  } catch (error) {
    console.error(error);
    return { isError: true };
  }
};

export default Page;

import { getCookiesFromHeaders } from '@/utils/next-helpers';
import styles from './page.module.scss';
import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';
import Error from '@/components/core/error';
import { INITIAL_ITEMS_PER_PAGE } from '@/utils/constants';
import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';
import { getMemberListForQuery } from '@/app/actions/members.actions';
import MembersToolbar from '@/components/page/members/members-toolbar';
import { toMembersListQuery } from '@/services/members/utils/toMembersListQuery';
import { BrowseAllLink } from '@/components/page/browse/BrowseIndexPage';
import { MembersContentLoader } from '@/components/page/members/MembersContentLoader';

async function Page(props: { searchParams: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams;
  const { userInfo } = await getCookiesFromHeaders();
  const parsedUserDetails: IUserInfo = userInfo;

  const { members, isError, totalMembers = 0, isLoggedIn } = await getPageData(searchParams);

  if (isError || !members) {
    return <Error />;
  }

  return (
    <div className={styles.members__right__content}>
      <MembersContentLoader listSearchParams={searchParams}>
        <div className={styles.members__right__toolbar}>
          <MembersToolbar searchParams={searchParams} totalMembers={totalMembers} userInfo={parsedUserDetails} />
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

  try {
    const { isLoggedIn, authToken } = await getCookiesFromHeaders();

    const memberList = await getMemberListForQuery(
      toMembersListQuery(searchParams),
      1,
      INITIAL_ITEMS_PER_PAGE,
      authToken,
    );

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

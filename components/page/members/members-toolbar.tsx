'use client';

import { useMemberAnalytics } from '@/analytics/members.analytics';
import useUpdateQueryParams from '@/hooks/useUpdateQueryParams';
import { IUserInfo } from '@/types/shared.types';
import { getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import { SORT_OPTIONS } from '@/utils/constants';
import { SortDropdown } from '@/components/common/filters/SortDropdown';

import { MEMBERS_SORT_OPTIONS } from './constants';
import { MembersSearch } from './MembersSearch';

interface IMembersToolbar {
  searchParams: Record<string, string>;
  totalMembers: number;
  userInfo: IUserInfo | undefined;
}

const MembersToolbar = (props: IMembersToolbar) => {
  const totalMembers = props?.totalMembers;
  const { updateQueryParams } = useUpdateQueryParams();
  const userInfo = props?.userInfo;
  const searchParams = props?.searchParams;

  const sortBy = searchParams['sort'] || SORT_OPTIONS.DEFAULT;

  const analytics = useMemberAnalytics();

  const onSortChange = (value: string) => {
    if (value === sortBy) return;
    triggerLoader(true);
    analytics.onSorByClicked(getAnalyticsUserInfo(userInfo), value);
    updateQueryParams('sort', value === SORT_OPTIONS.DEFAULT ? '' : value, searchParams);
  };

  return (
    <>
      <div className="toolbar">
        <div className="toolbar__left">
          <div className="toolbar__left__title-container">
            <h1 className="toolbar__left__title-container__title">Members</h1>
            <p className="toolbar__left__title__container__count">({totalMembers})</p>
          </div>
          <div className="toolbar__left__search">
            <MembersSearch />
          </div>
        </div>

        <div className="toolbar__right">
          <SortDropdown
            sortByLabel="Sort by:"
            options={MEMBERS_SORT_OPTIONS}
            currentSort={sortBy}
            onSortChange={onSortChange}
          />
        </div>
      </div>

      <style jsx>
        {`
          .toolbar {
            display: flex;
            justify-content: space-between;
            height: 40px;
            gap: 8px;
            width: 100%;
          }

          .toolbar__left {
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .toolbar__left__title-container {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0 0 0 0);
            white-space: nowrap;
            border: 0;
          }

          .toolbar__left__search {
            display: none;
          }

          .toolbar__right {
            display: flex;
            gap: 8px;
            align-items: center;
          }

          @media (min-width: 1024px) {
            .toolbar__right {
              gap: 16px;
            }

            .toolbar {
              background-color: #f1f5f9;
            }
            .toolbar__left {
              gap: 16px;
            }

            .toolbar__left__title-container {
              position: static;
              width: auto;
              height: auto;
              margin: 0;
              overflow: visible;
              clip: auto;
              white-space: normal;
              display: flex;
              gap: 8px;
              align-items: baseline;
            }

            .toolbar__left__search {
              display: block;
              width: 320px;
            }

            .toolbar__left__title-container__title {
              color: #0f172a;
              font-size: 28px;
              font-weight: 700;
              line-height: 40px;
            }

            .toolbar__left__title__container__count {
              color: #64748b;
              font-size: 14px;
              font-weight: 400;
              line-height: 20px;
            }
          }
        `}
      </style>
    </>
  );
};

export default MembersToolbar;

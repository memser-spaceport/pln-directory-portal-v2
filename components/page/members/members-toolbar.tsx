'use client';

import { useMemberAnalytics } from '@/analytics/members.analytics';
import FilterCount from '@/components/ui/filter-count';
import useUpdateQueryParams from '@/hooks/useUpdateQueryParams';
import { IUserInfo } from '@/types/shared.types';
import { getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import { EVENTS, SORT_OPTIONS } from '@/utils/constants';
import { SortDropdown } from '@/components/common/filters/SortDropdown';

import { countMembersFilters } from './utils/countMembersFilters';
import { MembersSearch } from './MembersSearch';

const MEMBERS_SORT_OPTIONS = [
  { value: SORT_OPTIONS.ASCENDING, label: 'A-Z (Ascending)' },
  { value: SORT_OPTIONS.DESCENDING, label: 'Z-A (Descending)' },
];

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

  const sortBy = searchParams['sort'] || SORT_OPTIONS.ASCENDING;

  const analytics = useMemberAnalytics();
  const filterCount = countMembersFilters(new URLSearchParams(searchParams));

  const onFilterClickHandler = () => {
    document.dispatchEvent(new CustomEvent(EVENTS.SHOW_MEMBERS_FILTER, { detail: true }));
  };

  const onSortChange = (value: string) => {
    if (value === sortBy) return;
    triggerLoader(true);
    analytics.onSorByClicked(getAnalyticsUserInfo(userInfo), value);
    updateQueryParams('sort', value, searchParams);
  };

  return (
    <>
      <div className="toolbar">
        <div className="toolbar__left">
          <button className="toolbar__left__filterbtn" onClick={onFilterClickHandler}>
            <img loading="lazy" alt="filter" src="/icons/filter.svg" height={20} width={20}></img>
            {filterCount > 0 && <FilterCount count={filterCount} />}
          </button>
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

          .toolbar__left__filterbtn {
            padding: 8px 12px 8px 12px;
            border: none;
            display: flex;
            gap: 8px;
            align-items: center;
            border-radius: 8px;
            background: #fff;
            height: inherit;
            box-shadow: 0px 1px 2px 0px rgba(15, 23, 42, 0.16);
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

            .toolbar__left__filterbtn {
              display: none;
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

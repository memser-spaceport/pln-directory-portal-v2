'use client';
import { IUserInfo } from '@/types/shared.types';
import { ITeamsSearchParams } from '@/types/teams.types';
import { useEffect, useState } from 'react';
import { EVENTS } from '@/utils/constants';
import { triggerLoader } from '@/utils/common.utils';
import { useRouter } from 'next/navigation';
import { MobileFilterSheet } from '@/components/common/filters/MobileFilterWrapper';
import ProjectFilter from './project-filter';
import s from './filter-wrapper.module.scss';

interface IFilterwrapper {
  userInfo: IUserInfo;
  searchParams: ITeamsSearchParams;
  focusAreas: any;
  selectedTeam: any;
  initialTeams: any;
  filters: any;
}

export default function FilterWrapper(props: IFilterwrapper) {
  const [isMobileFilter, setIsMobileFilter] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleShowFilter = (e: Event) => {
      setIsMobileFilter((e as CustomEvent<boolean>).detail);
    };

    document.addEventListener(EVENTS.SHOW_PROJECTS_FILTER, handleShowFilter);
    return () => {
      document.removeEventListener(EVENTS.SHOW_PROJECTS_FILTER, handleShowFilter);
    };
  }, []);

  useEffect(() => {
    triggerLoader(false);
  }, [router, props?.searchParams]);

  return (
    <div className={s.root}>
      {/* Below 1024px the filters open in the shared filter sheet (LAB-3653): its motion, backdrop and body lock. The
          toolbar's Filters button opens it and the panel's View button closes it, both through SHOW_PROJECTS_FILTER;
          the backdrop, ✕, Escape and a swipe down close it too. Filter changes inside it keep it open. */}
      <MobileFilterSheet open={isMobileFilter} onOpenChange={setIsMobileFilter}>
        <div className={s.mob} data-testid="projects-mobile-filter">
          <ProjectFilter {...props} />
        </div>
      </MobileFilterSheet>
      <div className={s.web}>
        <ProjectFilter {...props} />
      </div>
    </div>
  );
}

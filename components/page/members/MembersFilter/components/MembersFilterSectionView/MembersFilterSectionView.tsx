import { IUserInfo } from '@/types/shared.types';

import { MembersFilterSection } from '../../../types';
import { RolesSection } from '../RolesSection';
import { PortCoSection } from '../PortCoSection';
import { TopicsSection } from '../TopicsSection';
import { CheckSizeSection } from '../CheckSizeSection';
import { InvestorsSection } from '../InvestorsSection';
import { OfficeHoursSection } from '../OfficeHoursSection';
import { InvestorTypeSection } from '../InvestorTypeSection';
import { InvestmentFocusSection } from '../InvestmentFocusSection';
import { ResearchFocusAreaSection } from '../ResearchFocusAreaSection';

interface Props {
  section: MembersFilterSection;
  userInfo: IUserInfo;
  shouldClearTopicsSearch: boolean;
  onClearTopicsSearch: (shouldClear: boolean) => void;
}

export function MembersFilterSectionView(props: Props) {
  const { section, userInfo, shouldClearTopicsSearch, onClearTopicsSearch } = props;

  switch (section) {
    case 'officeHours':
      return <OfficeHoursSection onClearTopicsSearch={onClearTopicsSearch} />;
    case 'topics':
      return <TopicsSection shouldClearSearch={shouldClearTopicsSearch} />;
    case 'roles':
      return <RolesSection userInfo={userInfo} />;
    case 'portCo':
      return <PortCoSection />;
    case 'investors':
      return <InvestorsSection />;
    case 'investmentFocus':
      return <InvestmentFocusSection />;
    case 'investorType':
      return <InvestorTypeSection />;
    case 'checkSize':
      return <CheckSizeSection />;
    case 'researchFocusArea':
      return <ResearchFocusAreaSection />;
  }
}

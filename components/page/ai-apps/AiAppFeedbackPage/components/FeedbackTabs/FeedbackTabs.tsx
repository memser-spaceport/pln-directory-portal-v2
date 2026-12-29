import { Tabs } from '@/components/common/Tabs';

import type { FeedbackTab } from '../../types';

import s from './FeedbackTabs.module.scss';

interface Props {
  readonly tabs: FeedbackTab[];
  readonly activeTab: string;
  readonly onTabClick: (tab: string) => void;
}

/**
 * Received | Given on the AI Apps feedback page. It is the shared `common/Tabs` row (LAB-3481): one indicator slides
 * to the selected tab and moves at once with reduced motion. The arrow keys move focus; Enter, Space or a click
 * selects, so focus alone never changes the page.
 */
export function FeedbackTabs({ tabs, activeTab, onTabClick }: Props) {
  return (
    <Tabs
      ariaLabel="Feedback"
      activateOnFocus={false}
      value={activeTab}
      onValueChange={onTabClick}
      classes={{ root: s.tabs, tab: s.tab, indicator: s.activeIndicator, badge: s.tabCount }}
      tabs={tabs.map((tab) => ({ value: tab.name, label: tab.name, badge: <>{tab.count}</> }))}
    />
  );
}

import clsx from 'clsx';
import React from 'react';

import { Tabs as SharedTabs } from '@/components/common/Tabs';

import s from './tabs.module.scss';

interface TabsProps {
  tabs: any[];
  activeTab: string;
  errorInfo?: any;
  onTabClick: (item: string) => void;
  /** The tab list's accessible name. */
  ariaLabel?: string;
}

/**
 * The settings form's step tabs (member settings, manage members, manage teams). Since LAB-3481 they are the shared
 * `common/Tabs` row, so the line slides to the selected step and moves at once with reduced motion. The look, the
 * count and the red error state stay as they were. The arrow keys move focus; Enter, Space or a click selects.
 */
const Tabs: React.FC<TabsProps> = ({
  tabs,
  errorInfo = {},
  activeTab,
  onTabClick,
  ariaLabel = 'Settings sections',
}) => {
  const activeHasError = errorInfo[activeTab] === true;
  return (
    <SharedTabs
      ariaLabel={ariaLabel}
      activateOnFocus={false}
      value={activeTab}
      onValueChange={onTabClick}
      /* The old row called onTabClick on the selected step too (its analytics count the press). */
      onReselect={onTabClick}
      classes={{
        root: s.root,
        list: s.list,
        tab: s.tab,
        label: s.label,
        badge: s.count,
        indicator: clsx(s.indicator, activeHasError && s.indicatorError),
      }}
      tabs={tabs.map((tab) => ({
        value: tab.name,
        label: <span className={clsx(errorInfo[tab.name] === true && s.labelError)}>{tab.name}</span>,
        badge: tab.count > 0 ? <>{tab.count}</> : undefined,
      }))}
    />
  );
};

export default Tabs;

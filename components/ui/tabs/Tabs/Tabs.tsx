import React, { FC, PropsWithChildren, ReactNode } from 'react';
import { clsx } from 'clsx';

import { PillSwitch } from '@/components/ui/PillSwitch';

import s from './Tabs.module.css';

interface Props extends PropsWithChildren {
  tabs: { name: string; count?: number; endAdornment?: ReactNode }[];
  activeTab: string;
  errorInfo?: Record<string, boolean>;
  onTabClick: (item: string) => void;
  variant: 'primary' | 'secondary';
  /** The row's accessible name, for example "Teams to show". */
  label: string;
}

/**
 * A row of view buttons with a 2px underline under the active one. The underline is `PillSwitch`'s pill, drawn as
 * a line, so it slides to the tab pressed in 200ms ease-in-out and jumps with reduced motion (LAB-3481). Each tab is
 * a toggle button (`aria-pressed`) in a group named `label`. Every press calls `onTabClick`, the active tab's too.
 * `endAdornment` sits inside the button, so it must not be interactive. `children` render after the row.
 */
export const Tabs: FC<Props> = ({ tabs, activeTab, onTabClick, variant, errorInfo = {}, label, children }) => {
  return (
    <div
      className={clsx(s.root, {
        [s.secondary]: variant === 'secondary',
      })}
    >
      <PillSwitch
        kind="toggle"
        label={label}
        options={tabs.map((tab) => ({
          value: tab.name,
          label: (
            <>
              <span className={s.text}>
                {tab.name} {variant === 'secondary' && tab.count !== undefined && tab.count > 0 ? `(${tab.count})` : ''}
              </span>
              {tab.count !== undefined && tab.count > 0 && <span className={s.count}>{tab.count}</span>}
              {tab.endAdornment}
            </>
          ),
        }))}
        value={activeTab}
        onChange={onTabClick}
        className={s.tabsList}
        optionClassName={s.tab}
        activeOptionClassName={clsx(s.active, errorInfo[activeTab] === true && s.error)}
        pillClassName={s.indicator}
      />
      {children}
    </div>
  );
};

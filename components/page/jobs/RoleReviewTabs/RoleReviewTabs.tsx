'use client';

import { Tabs } from '@/components/common/Tabs';

import s from './RoleReviewTabs.module.scss';

export const ROLE_REVIEW_TAB_ALL = 'all';
export const ROLE_REVIEW_TAB_IN_REVIEW = 'in-review';
export type RoleReviewTab = typeof ROLE_REVIEW_TAB_ALL | typeof ROLE_REVIEW_TAB_IN_REVIEW;

interface RoleReviewTabsProps {
  value: RoleReviewTab;
  onChange: (value: RoleReviewTab) => void;
  /** The first tab's name: "All jobs" on a board card, "Open Jobs" on a team page. */
  allLabel: string;
  allCount: number;
  /** `undefined` while the private list loads or after it failed: the badge is then absent, not a false 0. */
  inReviewCount: number | undefined;
  /** Board cards use a shorter pill. The team page keeps the default size. */
  compact?: boolean;
}

/**
 * LAB-3603 R8, R12: the two views of one team's jobs. The host decides who sees it; the API decides which
 * rows exist. Counts are strings, because the shared Tabs component hides a `0` badge as falsy.
 */
export function RoleReviewTabs({ value, onChange, allLabel, allCount, inReviewCount, compact }: RoleReviewTabsProps) {
  return (
    <Tabs
      variant="pill"
      value={value}
      onValueChange={(next) =>
        onChange(next === ROLE_REVIEW_TAB_IN_REVIEW ? ROLE_REVIEW_TAB_IN_REVIEW : ROLE_REVIEW_TAB_ALL)
      }
      classes={{
        root: compact ? `${s.root} ${s.compactRoot}` : s.root,
        list: compact ? `${s.list} ${s.compactList}` : s.list,
        tab: compact ? s.compactTab : undefined,
        indicator: compact ? s.compactIndicator : undefined,
        badge: compact ? `${s.badge} ${s.compactBadge}` : s.badge,
      }}
      tabs={[
        { value: ROLE_REVIEW_TAB_ALL, label: allLabel, badge: String(allCount) },
        {
          value: ROLE_REVIEW_TAB_IN_REVIEW,
          label: 'In review',
          badge: inReviewCount === undefined ? undefined : String(inReviewCount),
        },
      ]}
    />
  );
}

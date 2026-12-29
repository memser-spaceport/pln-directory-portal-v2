'use client';

import { CommentIcon } from '@/components/icons';
import { PillSwitch } from '@/components/ui/PillSwitch';

import s from './FeedbackTabs.module.scss';

export type FeedbackTab = 'comment' | 'feedback';

type Props = {
  active: FeedbackTab;
  /** Comments on the app, shown beside the Comments tab. */
  commentCount: number;
  onSelect: (tab: FeedbackTab) => void;
};

/**
 * The switcher of the feedback drawer on an app's page (prototype
 * ai-apps-feedback-drawer): Feedback — the written form about the app, the
 * primary door — and Comments — the threads on the app, with comment mode on to
 * point at something. It sits under the drawer's title and stays in place when
 * the tab changes.
 */
export function FeedbackTabs({ active, commentCount, onSelect }: Props) {
  return (
    <PillSwitch
      kind="tabs"
      label="Feedback on this app"
      options={[
        { value: 'feedback', label: 'Feedback' },
        {
          value: 'comment',
          label: (
            <>
              <CommentIcon />
              Comments
              {commentCount > 0 && <span className={s.count}>{commentCount}</span>}
            </>
          ),
        },
      ]}
      value={active}
      onChange={onSelect}
      className={s.root}
      optionClassName={s.tab}
      activeOptionClassName={s.active}
      pillClassName={s.pill}
    />
  );
}

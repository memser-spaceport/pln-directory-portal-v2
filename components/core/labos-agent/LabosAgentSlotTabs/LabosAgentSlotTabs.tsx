'use client';

import { clsx } from 'clsx';

import { AiSearchIcon } from '@/components/icons/AiSearchIcon';
import { CommentIcon } from '@/components/icons';
import tabs from '@/components/page/ai-apps/components/FeedbackTabs/FeedbackTabs.module.scss';

import s from './LabosAgentSlotTabs.module.scss';

export type LabosAgentSlotTab = 'agent' | 'feedback';

interface Props {
  active: LabosAgentSlotTab;
  onSelect: (tab: LabosAgentSlotTab) => void;
}

/**
 * LAB-3467: Agent | Feedback, the title of whichever drawer holds the agent slot (dock prototype
 * `home-v2-agent-dock/AgentCorner` `SlotTabs`). Production's segmented control, FeedbackTabs (the AI Apps drawer's
 * Feedback | Comments), as pills. Both drawers draw it at the same place and width, so a press reads as a tab switch
 * in one drawer. The marks are the corner's: the AI mark and the comment glyph.
 */
export function LabosAgentSlotTabs({ active, onSelect }: Props) {
  return (
    <div className={clsx(tabs.root, s.slotTrack)} role="tablist" aria-label="Agent or feedback">
      <button
        type="button"
        role="tab"
        aria-selected={active === 'agent'}
        className={clsx(tabs.tab, s.slotTab, active === 'agent' && tabs.active)}
        onClick={() => onSelect('agent')}
        title="Agent (Ctrl J)"
      >
        <AiSearchIcon size={16} />
        Agent
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={active === 'feedback'}
        className={clsx(tabs.tab, s.slotTab, active === 'feedback' && tabs.active)}
        onClick={() => onSelect('feedback')}
      >
        {/* CommentIcon hardcodes its own 16px box and ignores props. */}
        <CommentIcon />
        Feedback
      </button>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { usePathname } from 'next/navigation';

import { useLabosAgentAnalytics } from '@/analytics/labos-agent.analytics';
import { AiSearchIcon } from '@/components/icons/AiSearchIcon';
import { CommentIcon } from '@/components/icons';
import { useIntroCollapse } from '@/components/page/ai-apps/components/FeedbackFabButton/hooks/useIntroCollapse';
import { FEEDBACK_CAPTURE_IGNORE_ATTR } from '@/components/page/ai-apps/components/screenshot-feedback/capturePage';
import { useShortcutLabels } from '@/components/page/ai-apps/shortcutKeys';
import { useCurrentUserStore } from '@/services/auth/store';
import {
  agentShortcutHint,
  useLabosAgentShortcut,
  useShowsKeyHint,
} from '@/services/labos-agent/hooks/useLabosAgentShortcut';
import { isAiAgentChatPath, LABOS_AGENT_PAGE_FOCUS_EVENT } from '@/services/labos-agent/labos-agent.handoff';
import { openAgentOnCurrentPage, openParkedOrCurrentAgent } from '@/services/labos-agent/labos-agent.slot';
import { keepInteractive, useIsPassthroughModalOpen } from '@/services/labos-agent/labos-agent.dialogs';
import { useLabosAgentStore } from '@/services/labos-agent/store';

import s from './LabosAgentCorner.module.scss';

interface Props {
  /** The member did not hide the feedback button. `false`: the corner holds the Agent tab only. */
  showFeedback: boolean;
  feedbackOpen: boolean;
  /** The feedback form takes a screenshot: the corner steps out of the picture. */
  feedbackHidden: boolean;
  onOpenFeedback: () => void;
  onCloseFeedback: () => void;
}

/** Tablet-landscape up (960, `styles/media.scss`): the story is a centered card with room to its right. */
export const WIDE_QUERY = '(min-width: 960px)';

function subscribeWide(onChange: () => void) {
  const mql = window.matchMedia?.(WIDE_QUERY);
  mql?.addEventListener?.('change', onChange);
  return () => mql?.removeEventListener?.('change', onChange);
}

const useIsWide = () =>
  useSyncExternalStore(
    subscribeWide,
    () => Boolean(window.matchMedia?.(WIDE_QUERY).matches),
    () => false,
  );

/**
 * The signed-in corner for a member with agent access (LAB-3302): one pill with an Agent tab and a Feedback tab, in
 * the place of the feedback button (dock prototype `home-v2-agent-dock/AgentCorner`). Agent and Ctrl/⌘ J open the
 * agent with the current page as context (`openAgent`). Feedback opens the same drawer as the feedback button.
 * One slot: when one opens, the other closes. The corner steps aside while either is open.
 */
export function LabosAgentCorner({
  showFeedback,
  feedbackOpen,
  feedbackHidden,
  onOpenFeedback,
  onCloseFeedback,
}: Props) {
  const isOpen = useLabosAgentStore((st) => st.isOpen);
  const closeAgent = useLabosAgentStore((st) => st.actions.closeAgent);
  const uid = useCurrentUserStore((st) => st.currentUser?.uid);
  const shortcuts = useShortcutLabels();
  const showsKeyHint = useShowsKeyHint();
  /*
   * Over the news story modal, from 960px up: the corner portals above the story with the Agent tab only (the feedback
   * drawer sits below the story). On phones the story fills the screen, so the corner stays under it. Ctrl/⌘ J works
   * at all widths.
   */
  const storyOpen = useIsPassthroughModalOpen();
  const wide = useIsWide();
  const overModal = storyOpen && wide;
  const slotOpen = isOpen || feedbackOpen;
  const isCollapsed = useIntroCollapse(slotOpen);
  const agentRef = useRef<HTMLButtonElement>(null);
  const openedHere = useRef(false);
  /*
   * LAB-3457: AI agent chat is the agent on a full page. There the corner keeps Feedback only (no second agent in the
   * panel), and Ctrl/⌘ J goes to the page's composer.
   */
  const onAgentPage = isAiAgentChatPath(usePathname());
  const { onSlotAgentTabClicked } = useLabosAgentAnalytics();

  const open = useCallback(
    (entryPoint: 'corner' | 'shortcut') => {
      // LAB-3467: Ctrl/⌘ J while the panel's Feedback tab parked the agent resumes it as the drawer's Agent tab does:
      // the same chat, draft and dock session, so no `agent-dock-closed` / `agent-dock-opened` pair. It sends
      // `agent-slot-agent-tab-clicked` with `trigger` `shortcut`. As the tab does, it opens first and then closes the
      // drawer (whose close forgets the parked agent), so it does not depend on batching.
      if (entryPoint === 'shortcut' && useLabosAgentStore.getState().parked) {
        const result = openParkedOrCurrentAgent(uid, entryPoint);
        onSlotAgentTabClicked(useLabosAgentStore.getState().context, { ...result, trigger: 'shortcut' });
        onCloseFeedback();
      } else {
        onCloseFeedback();
        // The page the member is on now, read at the press, so a query change (`?news=`) needs no re-render.
        // LAB-3297: `LabosAgentRoot` sends `agent-dock-opened` with this entry point.
        openAgentOnCurrentPage(uid, entryPoint);
      }
      openedHere.current = true;
    },
    [uid, onCloseFeedback, onSlotAgentTabClicked],
  );

  const onToggle = useCallback(() => {
    if (onAgentPage) {
      if (useLabosAgentStore.getState().isOpen) closeAgent();
      document.dispatchEvent(new CustomEvent(LABOS_AGENT_PAGE_FOCUS_EVENT));
    } else if (useLabosAgentStore.getState().isOpen) closeAgent();
    else open('shortcut');
  }, [onAgentPage, closeAgent, open]);

  /* A panel still open from the page before closes on AI agent chat: one agent at a time. Its chat stays. */
  useEffect(() => {
    if (onAgentPage && useLabosAgentStore.getState().isOpen) closeAgent();
  }, [onAgentPage, closeAgent]);

  useLabosAgentShortcut({ isEnabled: true, feedbackOpen, onToggle });

  /* One slot: the feedback drawer (button, Alt+F, the (?) menu) takes it from the agent. */
  const prevFeedbackOpen = useRef(feedbackOpen);
  useEffect(() => {
    if (feedbackOpen && !prevFeedbackOpen.current && useLabosAgentStore.getState().isOpen) closeAgent();
    prevFeedbackOpen.current = feedbackOpen;
  }, [feedbackOpen, closeAgent]);

  /* And the agent (any `openAgent` caller) takes it from the drawer. */
  const prevOpen = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !prevOpen.current && feedbackOpen) onCloseFeedback();
    /* Focus goes back to the Agent tab when the panel that it opened closes and leaves focus nowhere. */
    if (!isOpen && prevOpen.current && openedHere.current) {
      openedHere.current = false;
      const active = document.activeElement;
      if (!active || active === document.body) agentRef.current?.focus();
    }
    prevOpen.current = isOpen;
  }, [isOpen, feedbackOpen, onCloseFeedback]);

  const corner = (
    <div
      ref={overModal ? keepInteractive : undefined}
      {...{ [FEEDBACK_CAPTURE_IGNORE_ATTR]: '' }}
      className={clsx(s.corner, overModal && s.cornerOverModal, (slotOpen || feedbackHidden) && s.cornerHidden)}
      // The same marker as the feedback button: a floating control in this corner stacks above it on phones.
      data-feedback-fab=""
      aria-hidden={slotOpen || undefined}
    >
      <div
        className={s.dock}
        role="group"
        aria-label="Agent and feedback"
        data-collapsed={isCollapsed || slotOpen || overModal}
      >
        {!onAgentPage && (
          <button
            ref={agentRef}
            type="button"
            className={s.tab}
            aria-label="Agent"
            aria-keyshortcuts="Control+J Meta+J"
            tabIndex={slotOpen ? -1 : undefined}
            onClick={() => open('corner')}
          >
            <AiSearchIcon size={20} />
            <span className={s.tabLabel} aria-hidden>
              Agent
              {showsKeyHint && <kbd className={s.kbd}>{agentShortcutHint(shortcuts.mod)}</kbd>}
            </span>
          </button>
        )}
        {showFeedback && !overModal && (
          <button
            type="button"
            className={clsx(s.tab, s.feedbackTab)}
            aria-label="Give feedback"
            aria-keyshortcuts={shortcuts.openAria}
            tabIndex={slotOpen ? -1 : undefined}
            onClick={onOpenFeedback}
          >
            {/* CommentIcon hardcodes its own 16px box and ignores props. */}
            <CommentIcon />
            <span className={s.tabLabel} aria-hidden>
              Feedback
            </span>
          </button>
        )}
      </div>
    </div>
  );

  // AI agent chat with the feedback button hidden: nothing is left in the corner (Ctrl/⌘ J still works).
  if (onAgentPage && !showFeedback) return null;
  return overModal ? createPortal(corner, document.body) : corner;
}

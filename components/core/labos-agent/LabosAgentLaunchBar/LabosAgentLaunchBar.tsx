'use client';

import { usePathname } from 'next/navigation';

import { HighlightsBar } from '@/components/core/navbar/components/HighlightsBar';
import { CloseIcon } from '@/components/icons';
import { useOneTimeCallout } from '@/hooks/useOneTimeCallout';
import { useCurrentUserStore } from '@/services/auth/store';
import { useFeedbackDrawerStore } from '@/services/feedback/store';
import { LABOS_AGENT_LAUNCH_BAR_FLAG } from '@/services/labos-agent/constants';
import { isAiAgentChatPath, LABOS_AGENT_PAGE_FOCUS_EVENT } from '@/services/labos-agent/labos-agent.handoff';
import { currentPageContext } from '@/services/labos-agent/labos-agent.current-page';
import { isUnreadablePage } from '@/services/labos-agent/labos-agent.page-context';
import { useLabosAgentStore } from '@/services/labos-agent/store';

// The MCP bar's layout, unchanged (LAB-3486 keeps the "New" pill, the layout and the ✕).
import s from '@/components/core/mcp-hints/McpLaunchBar.module.scss';

/**
 * The LabOS agent launch bar in SiteHeader (LAB-3486), in the MCP bar's slot, for members with agent access
 * (`LaunchBar` picks). "Try it" opens the agent on the current page, as the corner's Agent control does: the feedback
 * drawer closes, and on AI agent chat the page's composer takes focus instead. Only ✕ closes the bar, once per member.
 */
export function LabosAgentLaunchBar() {
  const pathname = usePathname();
  const uid = useCurrentUserStore((st) => st.currentUser?.uid);
  const openAgent = useLabosAgentStore((st) => st.actions.openAgent);
  const closeFeedback = useFeedbackDrawerStore((st) => st.actions.closeDrawer);
  const closed = useOneTimeCallout(LABOS_AGENT_LAUNCH_BAR_FLAG);

  if (!closed.open) return null;

  const tryIt = () => {
    if (isAiAgentChatPath(pathname)) {
      document.dispatchEvent(new CustomEvent(LABOS_AGENT_PAGE_FOCUS_EVENT));
      return;
    }
    closeFeedback();
    // LAB-3297: `LabosAgentRoot` sends `agent-dock-opened` with this entry point.
    openAgent({
      context: currentPageContext(uid),
      entryPoint: 'launch-bar',
      pageLocked: isUnreadablePage(window.location.pathname),
    });
  };

  return (
    <HighlightsBar>
      <div className={s.launch}>
        <div className={s.launchMain}>
          <span className={s.launchNew}>New</span>
          <span className={s.launchText}>
            Meet the LabOS agent. Ask it anything about the network, or have it complete a LabOS task for you.
          </span>
          <button type="button" className={s.launchCta} onClick={tryIt}>
            Try it
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path
                d="M2.5 6h7M6.5 3l3 3-3 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <button type="button" className={s.launchClose} aria-label="Close" onClick={closed.dismiss}>
          <CloseIcon />
        </button>
      </div>
    </HighlightsBar>
  );
}

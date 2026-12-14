'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

import { useCurrentUserStore } from '@/services/auth/store';

import { isUnreadablePage, pageContextFromLocation } from '../labos-agent.page-context';
import { useLabosAgentStore } from '../store';

/**
 * LAB-3469: the panel keeps its one chat from page to page. When the member goes to another page (a new path) with the
 * panel open, the page chip follows: the agent reads the new page (`pageContextFromLocation`, as the corner does), and
 * each next turn sends it as its `context`. A change of the query only (a news story or a job drawer that opens or
 * closes on the same page) keeps the chip, so "Ask a follow-up", which closes the story, keeps the story.
 * `LabosAgentRoot` runs this once for the app.
 */
export function useLabosAgentFollowPage() {
  const pathname = usePathname();
  const uid = useCurrentUserStore((st) => st.currentUser?.uid);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const { isOpen, actions } = useLabosAgentStore.getState();
    if (!isOpen) return;
    actions.followPage(
      pageContextFromLocation(window.location.pathname, window.location.search, uid),
      isUnreadablePage(window.location.pathname),
    );
  }, [pathname, uid]);
}

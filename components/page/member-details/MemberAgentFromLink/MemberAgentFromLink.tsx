'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentAccess } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { LABOS_AGENT_PROFILE_FILL } from '@/services/labos-agent/constants';
import { useOpenAgent } from '@/services/labos-agent/store';
import { stripSearchParam } from '@/components/page/team-details/utils/stripSearchParam';

/** `?agent=profile` on the member's own profile opens the LabOS agent there (LAB-3547, the M1 email's agent link). */
export const AGENT_PARAM = 'agent';
export const AGENT_PROFILE_VALUE = 'profile';

interface Props {
  profileUid: string;
}

/**
 * Opens the LabOS agent with "Your profile" as context and "Update my profile: " in the composer (the same text as the
 * "Update my profile" prompt chip, so the member only adds what to update) when the signed-in member lands on their OWN profile with
 * `?agent=profile` and passes the agent gate (LAB-3547, R8). Renders nothing.
 *
 * Open question 4 of LAB-3547 (the URL parameter and this behaviour) is the lead's assumption, not a design decision.
 *
 * It waits for access `on`: on the first render after hydration the gate reads its server snapshot (`off`), so an
 * earlier `off` is not final. When access is `on`, the param is acted on once and dropped from the address bar, so a
 * reload shows the plain profile. Someone else's profile never opens the agent. A member without access keeps the
 * param, which does nothing.
 */
export function MemberAgentFromLink({ profileUid }: Props) {
  const searchParams = useSearchParams();
  const requested = searchParams?.get(AGENT_PARAM) === AGENT_PROFILE_VALUE;
  const hasAccess = useLabosAgentAccess();
  const { currentUser } = useCurrentUserStore();
  const openAgent = useOpenAgent();
  const handled = useRef(false);

  useEffect(() => {
    if (!requested || !hasAccess || handled.current) return;
    handled.current = true;
    if (currentUser?.uid === profileUid) {
      openAgent({
        context: { page: 'profile', label: 'Your profile' },
        prefill: LABOS_AGENT_PROFILE_FILL,
        entryPoint: 'activation-email',
      });
    }
    stripSearchParam(AGENT_PARAM);
  }, [currentUser?.uid, hasAccess, openAgent, profileUid, requested]);

  return null;
}

export default MemberAgentFromLink;

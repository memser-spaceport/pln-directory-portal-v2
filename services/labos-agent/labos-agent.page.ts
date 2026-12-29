import type { IUserInfo } from '@/types/shared.types';

import { LABOS_AGENT_PROFILE_FILL, LABOS_AGENT_PROFILE_PROMPT } from './constants';

/** What a request prompt is about: its glyph (prototype `agent/script.tsx` `Topic`). */
export type LabosAgentRequestTopic = 'intro' | 'team' | 'profile';

export interface LabosAgentRequestPrompt {
  text: string;
  topic: LabosAgentRequestTopic;
  fill?: string;
}

/**
 * LAB-3457: the request prompts of the new chat (LAB-3492: one list, no heading). The prototype's role prompts (`agent/script.tsx`
 * `rolePrompts`), kept to the actions the agent has in v0: intro drafts for members who can request intros,
 * team edits for team leads and Team Admins, profile edits for everyone. Team news and forum drafts come with their own tickets.
 * Order as in the prototype: intro, team, profile.
 */
export function labosAgentRequestPrompts(input: {
  canRequestIntro: boolean;
  user: Pick<IUserInfo, 'leadingTeams' | 'adminTeams' | 'mainTeamName'> | null;
}): LabosAgentRequestPrompt[] {
  const { canRequestIntro, user } = input;
  const prompts: LabosAgentRequestPrompt[] = [];
  if (canRequestIntro) {
    prompts.push({
      text: "I need intros to founders who raised a Series A this year, I'm planning a fundraise",
      topic: 'intro',
    });
  }
  const team = user?.mainTeamName?.trim();
  if (team && (user?.leadingTeams?.length || user?.adminTeams?.length)) {
    prompts.push({ text: `Update ${team}’s profile from its website`, topic: 'team' });
  }
  prompts.push({ text: LABOS_AGENT_PROFILE_PROMPT, topic: 'profile', fill: LABOS_AGENT_PROFILE_FILL });
  return prompts;
}

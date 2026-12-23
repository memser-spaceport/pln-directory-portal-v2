export enum LabosAgentQueryKeys {
  ACCESS = 'labos-agent-access',
  /** LAB-3457: T1, the history list. */
  THREADS = 'labos-agent-threads',
  /** LAB-3457: T2, one thread with its turns. */
  THREAD = 'labos-agent-thread',
}

export const LABOS_AGENT_ENDPOINTS = {
  chat: '/v1/labos-agent/chat',
  access: '/v1/labos-agent/access',
  confirm: '/v1/labos-agent/actions/confirm',
  mentions: '/v1/labos-agent/mentions',
  /** LAB-3457: T1 (GET); `threads/:threadId` is T2 (GET) and T3 (DELETE). */
  threads: '/v1/labos-agent/threads',
  /** LAB-3457: C5. */
  draftConfirm: '/v1/labos-agent/drafts/confirm',
} as const;

/** LAB-3457: the T1 page size of the history rail (the backend allows 1 to 50); "Load more" asks for the next. */
export const LABOS_AGENT_THREADS_PAGE_SIZE = 20;
/** LAB-3457: while the History search has text, the rail loads T1 pages up to this many rows, so search covers them. */
export const LABOS_AGENT_HISTORY_SEARCH_CAP = 500;

/** C1 request limits. */
export const LABOS_AGENT_MESSAGE_MAX = 2000;

/** S6 (contract 10.3): at most 5 mentions in one C1 message. */
export const LABOS_AGENT_MAX_MENTIONS = 5;

/** S6-F8: the picker calls C4 this long after the last key (the Forum mention debounce). */
export const LABOS_AGENT_MENTION_DEBOUNCE_MS = 300;

/** S6-F1: the `@` query is up to 30 characters (the prototype rule). C4 allows 64. */
export const LABOS_AGENT_MENTION_QUERY_MAX = 30;

/** S6 picker texts. Fixed by LAB-3318 and contract 10.9. */
export const LABOS_AGENT_MENTION_TEXT = {
  addTooltip: 'Add a page, story, team or member (or type @)',
  hintEmpty: 'Mention a page, story, team or member',
  hintMatching: (query: string) => `Matching "${query}"`,
  searchFailed: 'Search is not available. Try again.',
  limitReached: `You can add up to 5 items.`,
  /**
   * LAB-3474: the dock prototype's placeholders (home-v2-agent-dock `agentPlaceholder`), without "or paste a link":
   * v0 has no tool that reads a pasted page. Short enough for one line at 390px, so no narrow variant (D7).
   */
  placeholderIntro: 'Ask for an intro',
  placeholderOther: 'Tell it what to update',
  noContext: "I'm not reading any page right now. Add one with + or type @ to point me at a story, team or member.",
  mentionNotFound: (label: string) => `The agent cannot read ${label}. Remove it and ask again.`,
  /** Oleg, #labos-team: with the ellipsis character (U+2026). */
  searching: 'Searching…',
  mentionNotFoundUnknown: 'The agent cannot read one of the items you added. Remove it and ask again.',
} as const;

export const LABOS_AGENT_PROFILE_PROMPT = 'Update my profile';
export const LABOS_AGENT_PROFILE_FILL = `${LABOS_AGENT_PROFILE_PROMPT}: `;

/**
 * LAB-3473: the panel's new-chat state, from the dock prototype (home-v2-agent-dock `AgentDock` greeting, `agentIntro`,
 * `agentPrompts`; `AgentProfilePage` `PROFILE_PROMPTS`). The intro variant is the prototype's portfolio founder, for
 * members who can request intros (`useIntroRequestEligibility`). v0 has no forum or job drafts, no intro without a
 * target and no reading of a pasted link, so the prototype's Intro, Team and Forum cards are left out, and the member
 * line has no "or draft".
 */
export const LABOS_AGENT_EMPTY_TEXT = {
  greeting: (firstName?: string | null) =>
    firstName ? `Hi ${firstName}, what can I do for you?` : 'Hi, what can I do for you?',
  lineIntro:
    'Tell me what you need from the PL Venture team and I’ll write the request. Nothing is sent or changed until you confirm.',
  lineOther: 'Tell me what to update. Nothing changes until you confirm.',
  /** The news story and intro pages keep their own lines. */
  lineStory: 'I read this story with you and can search LabOS news and the web.',
  lineIntroPage: 'I can write a draft of your intro request. You check it and send it.',
  topics: { news: 'News', profile: 'Profile' },
  /** The prototype's profile-page card, with "this member": the page context has no name. */
  memberPagePrompt: 'What is this member working on, and why would we talk?',
  networkPrompt: 'What happened in the network this week?',
  storyPrompts: ['Summarize this story', 'Why does this matter?', 'Which other teams work on this?'],
} as const;

/**
 * The local feature gate. On since D1 landed (LAB-3344, option A: staff and the pilot list). The backend gate
 * (`GET /v1/labos-agent/access`, the `labos_agent_pilot` policy) still decides for each member.
 * `localStorage['labos-agent'] = 'off'` turns it off in one browser.
 */
export const LABOS_AGENT_ENABLED_BY_DEFAULT = true;

/** The panel talks to the live C1 endpoint. `true` makes the mock the default again. */
export const LABOS_AGENT_MOCK_BY_DEFAULT = false;

/** localStorage key. The value `on` turns the gate on in this browser, for development and QA. */
export const LABOS_AGENT_GATE_STORAGE_KEY = 'labos-agent';

/** localStorage key. The value `mock` sends chat to the mock client in this browser, for development and QA. */
export const LABOS_AGENT_API_STORAGE_KEY = 'labos-agent-api';

/** LAB-3429 texts, verbatim from the prototype `prototypes/entries/agent` (design LAB-3389, update of 2026-11-25). */
export const LABOS_AGENT_HANDOFF_TEXT = {
  action: 'AI Agent',
  actionAria: 'Open in AI Agent (new tab)',
  tooltip: 'Open this chat in AI Agent (new tab)',
  tooltipDisabled: 'Ask something first, then continue in AI Agent',
  historyTrigger: 'Agent history',
  historyTitle: 'History',
  historyLink: 'All AI Agent chats',
  historyLinkAria: 'All AI Agent chats (opens in a new tab)',
  resizeAria: 'Resize the agent panel',
  resizeTitle: 'Drag to resize · double-click to reset',
} as const;

/** LAB-3429 Decision 4: the page chip. `Context` and `Not in context` sit before the page name. */
export const LABOS_AGENT_CONTEXT_TEXT = {
  attached: 'Context',
  removed: 'Not in context',
  locked: 'Can’t read this page',
  lockedTitle:
    'The agent can’t read this page: settings and notifications stay private. Ask anyway, or add something with +.',
  pickerTitle: 'Add context',
} as const;

/**
 * LAB-3457: AI agent chat (`/ai-search`) runs on the agent for members inside the gate. Texts verbatim from Polina's
 * prototype `prototypes/entries/ai-search-page` (develop a68f8a668, PR #3735 "AI search merged with AI agent").
 */
export const LABOS_AGENT_PAGE_TEXT = {
  placeholder: 'Ask, request an intro, or type @',
  line: 'Ask about the network, or make a request.',
  composerAria: 'Message the agent',
  chipsAria: 'What the agent reads',
  /** A saved chat (T2) did not load. */
  loadFailed: 'This chat could not be loaded.',
  loadRetry: 'Try again',
} as const;

/** LAB-3457 / LAB-3492: the new chat shows up to 3 request prompts, one list with no heading. */
export const LABOS_AGENT_PAGE_PROMPT_COUNT = 3;

/** LAB-3457: the store key of a page chat. One chat per thread. */
export const labosAgentPageChatKey = (threadId: string) => `ai-search:${threadId}`;

/** LAB-3469: the store key of the panel's one chat. The chat goes with the member from page to page. */
export const LABOS_AGENT_PANEL_CHAT_KEY = 'panel';

/**
 * LAB-3783: the store key of the panel's chat about one candidate. It is apart from the member's normal chat, lives in
 * memory only, and is dropped when another person opens.
 */
export const LABOS_AGENT_CANDIDATE_CHAT_PREFIX = 'candidate:';
export const labosAgentCandidateChatKey = (memberUid: string) => `${LABOS_AGENT_CANDIDATE_CHAT_PREFIX}${memberUid}`;

/**
 * LAB-3783: the new chat about a candidate, verbatim from the prototype (`prototypes/entries/job-board/poolAgent.tsx`
 * `candidateGreeting`, `candidatePrompts`). Not in the prototype: `introCvUnread`, `notSaved`, `placeholder` and `refused`.
 */
export const LABOS_AGENT_CANDIDATE_TEXT = {
  greeting: (name: string) => `Ask me about ${name}`,
  introCv: (name: string) =>
    `I’ve read ${name}’s profile and CV. I can pull out the key skills from the CV, sum it up, or draft a first message.`,
  /** There is a CV, but the agent does not have it: still in reading, or it could not be read. */
  introCvUnread: (name: string) =>
    `I’ve read ${name}’s profile. I can draft a first message from what the profile says.`,
  introNoCv: (name: string) =>
    `I’ve read ${name}’s profile. There’s no CV, so I can draft a first message from what the profile says.`,
  skillsPrompt: (name: string) => `What are ${name}’s key skills, based on the CV?`,
  draftPrompt: (name: string) => `Draft a message to ${name}`,
  summaryPrompt: (name: string) => `Summarize ${name}’s CV`,
  notSaved: 'This chat isn’t saved. It starts over for each person.',
  placeholder: (name: string) => `Ask about ${name}`,
  /** One neutral line for every refusal. */
  refused: 'The agent can’t answer about this candidate right now.',
  copy: 'Copy',
  copied: 'Copied',
} as const;

/** LAB-3749: the panel keeps its chat for 30 minutes since the last activity (`labos-agent.panel-window.ts`). */
export const LABOS_AGENT_PANEL_WINDOW_MS = 30 * 60 * 1000;

/** LAB-3472: the Recent chats list in the panel's History menu (prototype `home-v2-agent-dock` `AgentHistoryMenu`). */
export const LABOS_AGENT_RECENT_TEXT = {
  title: 'Recent chats',
  loading: 'Loading…',
  /** The History rail's empty text on AI agent chat. */
  empty: 'Your conversations will appear here once you start chatting!',
  failed: 'Your chats could not be loaded.',
  retry: 'Try again',
} as const;

/** LAB-3471: the panel while it loads the saved chat (after a reload, or a Recent chats row). */
export const LABOS_AGENT_PANEL_LOAD_TEXT = {
  loading: 'Loading your chat…',
} as const;

/** LAB-3457: the History rail's paging, for members inside the agent gate. */
export const LABOS_AGENT_HISTORY_TEXT = {
  loadMore: 'Load more chats',
  loadingMore: 'Loading…',
} as const;

/**
 * LAB-3486: one-time flag of the LabOS agent launch bar in SiteHeader. A new key, so members who closed the MCP bar
 * (`mcp_launch_bar`) still see the agent bar once. The server ui-flags take any key.
 */
export const LABOS_AGENT_LAUNCH_BAR_FLAG = 'labos_agent_launch_bar';

/**
 * LAB-3358: the turn line for the daily limit on C1 (a 429 `RATE_LIMITED`; 50 messages per member per UTC day, Vova's
 * values, Nov 30). `time` is the reset in the member's own time zone. A body with no `limit` or `resetAt` shows its
 * own `message`, then `fallback`.
 */
export const LABOS_AGENT_DAILY_LIMIT_TEXT = {
  reached: (limit: number, time: string) =>
    `You've reached today's limit of ${limit} messages to the agent. You can ask again after ${time}.`,
  tomorrow: (time: string) => `${time} tomorrow`,
  fallback: "You've reached today's message limit for the agent. Try again later.",
} as const;

import { create } from 'zustand';

import type {
  LabosAgentChat,
  LabosAgentEntryPoint,
  LabosAgentMentionChip,
  LabosAgentOpenContext,
  LabosAgentSession,
  LabosAgentSurface,
  LabosAgentTurn,
} from '@/types/labos-agent.types';
import { generateUUID } from '@/utils/common.utils';

import { LABOS_AGENT_PANEL_CHAT_KEY } from './constants';

/**
 * One key per page the agent reads: one per story, member, team, job and intro target, one for Home, one for no
 * context. LAB-3469: it no longer keys a chat (the panel has one chat, `LABOS_AGENT_PANEL_CHAT_KEY`). It marks the
 * pages C1 could not read (S5-C29) and tells whether `openAgent` opens on the same page (the dock session).
 */
export function contextKey(context: LabosAgentOpenContext | null): string {
  if (!context) return 'none';
  if (context.page === 'news-story') return `news-story:${context.newsUid}`;
  if (context.page === 'intro') return `intro:${context.introTarget.type}:${context.introTarget.uid}`;
  if (context.page === 'member') return `member:${context.memberUid}`;
  if (context.page === 'team') return `team:${context.teamUid}`;
  if (context.page === 'job') return context.jobUid ? `job:${context.jobUid}` : 'job';
  return context.page;
}

/** LAB-3467: what the member typed and did not send: the composer text and its @mention chips. */
export interface LabosAgentComposerDraft {
  readonly text: string;
  readonly mentions: readonly LabosAgentMentionChip[];
}

/**
 * LAB-3467: the agent as it was when the member pressed the panel's Feedback tab. The Agent tab of the feedback drawer
 * brings it back (`labos-agent.slot.ts`), and its dock session goes on.
 */
export interface LabosAgentParked {
  readonly context: LabosAgentOpenContext | null;
  readonly pageLocked: boolean;
  readonly readsPage: boolean;
  /** The page (path and query) the agent was parked on. */
  readonly href: string;
  /** The unsent composer text and chips. The panel unmounts while parked, so they come back from here. */
  readonly draft: LabosAgentComposerDraft | null;
}

interface LabosAgentState {
  readonly isOpen: boolean;
  /** The page the agent reads. `null`: no page context. */
  readonly context: LabosAgentOpenContext | null;
  /**
   * S5 (LAB-3302): `false` after the member removes the page chip. Then C1 sends no `context`. Each `openAgent` sets it
   * back to `true`, except on a page in `unreadablePages` (a page 404, S5-C29): that page opens with the chip off.
   */
  readonly readsPage: boolean;
  /**
   * LAB-3429: the panel opened on a page the agent can't read (`isUnreadablePage`: settings, notifications). The chip
   * says "Can't read this page". The context is `null` there, so the agent reads no page.
   */
  readonly pageLocked: boolean;
  /**
   * The chats in this tab. LAB-3469: the panel has one chat (`LABOS_AGENT_PANEL_CHAT_KEY`), whatever page it reads:
   * it outlives the panel and the navigation, and only the page chip follows the page. AI agent chat keeps one chat
   * per thread (`labosAgentPageChatKey`). LAB-3471: a reload restores the panel chat from its saved thread
   * (`labos-agent.panel-thread.ts`).
   */
  readonly chats: Record<string, LabosAgentChat>;
  /**
   * LAB-3469: the member whose panel chat the store holds. When the signed-in member changes (sign-out, another
   * member), the panel chat, the sent intro targets and the unreadable pages are dropped first.
   */
  readonly panelOwner: string | null;
  /**
   * LAB-3471 / LAB-3472: the saved thread the panel is loading (T2), or failed to load (`error`, with Try again).
   * `null`: nothing to load.
   */
  readonly panelLoad: { readonly status: 'loading' | 'error'; readonly threadId: string } | null;
  /** S5-C29: the pages C1 could not read in this tab, by `contextKey`. The panel opens on them with the chip off. */
  readonly unreadablePages: Record<string, true>;
  /**
   * The first message to put in the composer when the panel opens (S3: "Help me write an intro request to <name>.").
   * The member can change it before they send. The panel takes it once and clears it.
   */
  readonly prefill: string | null;
  /**
   * The intro targets that got a C3 send from a draft card in this page visit, by `introRequestTargetKey` (S3). C3 has
   * no duplicate check, so a later draft card for the same target shows "Intro already requested" and no Send.
   */
  readonly sentIntroTargets: Record<string, true>;
  /**
   * LAB-3297: the dock session of the agent events. It stays after the close, so a stream that ends after the close
   * still sends its events with the right `conversationId`. `null` before the first open.
   */
  readonly session: LabosAgentSession | null;
  /**
   * LAB-3467: the agent the panel's Feedback tab parked. While it is set the panel is closed, but its dock session has
   * not ended: the drawer's Agent tab goes on with it (`openAgent` with `resume`). Any other close or open clears it.
   */
  readonly parked: LabosAgentParked | null;
  /**
   * LAB-3467: the parked draft on its way back to the panel. `openAgent` with `resume` sets it, the panel puts it in the
   * composer once (`clearResumeDraft`). Any other open, a close and a member switch clear it.
   */
  readonly resumeDraft: LabosAgentComposerDraft | null;
  /**
   * LAB-3457: the session of the chat open on the AI agent chat page, for the agent events with `surface: 'page'`.
   * Each new or opened page chat starts one. `null` before the page shows the agent.
   */
  readonly pageSession: LabosAgentSession | null;
  readonly actions: {
    /**
     * The one "open with context" call (LAB-3298). Opens the panel on this context. S2–S5 reuse it.
     * LAB-3469: the panel's one chat comes back, with this context as the page it reads.
     */
    openAgent: (options?: {
      context?: LabosAgentOpenContext | null;
      prefill?: string;
      /** LAB-3297: for the agent events. Default `corner`. */
      entryPoint?: LabosAgentEntryPoint;
      /** LAB-3429: the page under the panel is one the agent can't read. Default `false`. */
      pageLocked?: boolean;
      /**
       * LAB-3467: the drawer's Agent tab. When the panel's Feedback tab parked the agent, its dock session goes on
       * (whatever the context), so a tab switch starts no new session.
       */
      resume?: boolean;
    }) => void;
    /** LAB-3297: adds to a count of the current session of a surface (default: the dock session). */
    countSession: (
      field: 'turnCount' | 'actionCount' | 'confirmedCount',
      by?: number,
      surface?: LabosAgentSurface,
    ) => void;
    /** LAB-3457: a new page chat on AI agent chat starts a new page session (a new `conversationId`). */
    startPageSession: (context?: LabosAgentOpenContext | null) => void;
    /**
     * LAB-3457: the page's chat, by its own key and thread id. Creates the chat with these turns when the key has none;
     * an existing chat stays as it is.
     */
    ensureChat: (key: string, threadId: string, turns?: LabosAgentTurn[]) => void;
    /**
     * LAB-3469: the member went to another page with the panel open. The chat stays; the chip reads the new page
     * (`null` for a page with no context; `pageLocked` for one the agent can't read). The dock session stays.
     */
    followPage: (context: LabosAgentOpenContext | null, pageLocked?: boolean) => void;
    /** LAB-3469: the signed-in member changed. A different member drops the panel chat and its state, and the panel closes. */
    setPanelOwner: (uid: string | null) => void;
    /** LAB-3471 / LAB-3472: the panel chat becomes this saved thread with these turns. */
    loadPanelChat: (threadId: string, turns: LabosAgentTurn[]) => void;
    setPanelLoad: (load: LabosAgentState['panelLoad']) => void;
    /** The chip ✕ (`false`) and "Read this page" (`true`), LAB-3302. */
    setReadsPage: (readsPage: boolean) => void;
    /** The panel calls this after it puts `prefill` in the composer. */
    clearPrefill: () => void;
    markIntroTargetSent: (key: string) => void;
    closeAgent: () => void;
    /** LAB-3467: the panel's Feedback tab. Closes the panel and keeps its dock session for the Agent tab. */
    parkForFeedback: (parked: LabosAgentParked) => void;
    /** LAB-3467: the feedback drawer closed without the Agent tab. The parked session ends. */
    forgetParked: () => void;
    /** LAB-3467: the panel put the resumed draft back in the composer. */
    clearResumeDraft: () => void;
    /** S5-C29: C1 cannot read this page (`contextKey`). A new open on it starts with the chip off. */
    markPageUnreadable: (pageKey: string) => void;
    /** Changes the turns of one chat. Creates the chat (and its `threadId`) on first use. */
    updateTurns: (key: string, update: (turns: LabosAgentTurn[]) => LabosAgentTurn[]) => void;
    /** New chat: a new `threadId` and no turns. */
    resetChat: (key: string) => void;
    /**
     * LAB-3457: C1 said `THREAD_NOT_FOUND` (the thread was deleted, or is not the member's). The chat keeps its turns
     * and gets a new `threadId`, which comes back.
     */
    renewThread: (key: string) => string;
  };
}

export const useLabosAgentStore = create<LabosAgentState>((set, get) => ({
  isOpen: false,
  context: null,
  readsPage: true,
  pageLocked: false,
  chats: {},
  panelOwner: null,
  panelLoad: null,
  unreadablePages: {},
  prefill: null,
  sentIntroTargets: {},
  session: null,
  parked: null,
  resumeDraft: null,
  pageSession: null,
  actions: {
    openAgent: ({ context = null, prefill, entryPoint = 'corner', pageLocked = false, resume = false } = {}) =>
      set((state) => {
        const readsPage = !state.unreadablePages[contextKey(context)];
        // LAB-3297: a closed panel, or a new context in the open panel, starts a new dock session.
        // LAB-3467: except the Agent tab after the Feedback tab: a tab switch keeps the session.
        const sameSession =
          !!state.session &&
          ((resume && !!state.parked) || (state.isOpen && contextKey(state.context) === contextKey(context)));
        return {
          isOpen: true,
          parked: null,
          resumeDraft: resume ? (state.parked?.draft ?? null) : null,
          context,
          readsPage,
          pageLocked: !context && pageLocked,
          prefill: prefill ?? null,
          session: sameSession
            ? state.session
            : {
                conversationId: generateUUID(),
                entryPoint,
                context,
                contextAttached: !!context && readsPage,
                openedAt: Date.now(),
                turnCount: 0,
                actionCount: 0,
                confirmedCount: 0,
              },
        };
      }),
    countSession: (field, by = 1, surface = 'panel') =>
      set((state) => {
        const slot = surface === 'page' ? 'pageSession' : 'session';
        const current = state[slot];
        return current ? { [slot]: { ...current, [field]: current[field] + by } } : {};
      }),
    startPageSession: (context = null) =>
      set({
        pageSession: {
          conversationId: generateUUID(),
          entryPoint: 'ai-search-page',
          context,
          contextAttached: !!context,
          openedAt: Date.now(),
          turnCount: 0,
          actionCount: 0,
          confirmedCount: 0,
        },
      }),
    ensureChat: (key, threadId, turns = []) =>
      set((state) => (state.chats[key] ? {} : { chats: { ...state.chats, [key]: { threadId, turns } } })),
    followPage: (context, pageLocked = false) =>
      set((state) => ({
        context,
        readsPage: !state.unreadablePages[contextKey(context)],
        pageLocked: !context && pageLocked,
      })),
    setPanelOwner: (uid) =>
      set((state) => {
        if (state.panelOwner === uid) return {};
        const chats = { ...state.chats };
        delete chats[LABOS_AGENT_PANEL_CHAT_KEY];
        return {
          panelOwner: uid,
          chats,
          panelLoad: null,
          sentIntroTargets: {},
          unreadablePages: {},
          prefill: null,
          parked: null,
          resumeDraft: null,
          // A chat of the member before never shows to this one, not even for a moment.
          isOpen: state.panelOwner === null ? state.isOpen : false,
        };
      }),
    loadPanelChat: (threadId, turns) =>
      set((state) => ({ chats: { ...state.chats, [LABOS_AGENT_PANEL_CHAT_KEY]: { threadId, turns } } })),
    setPanelLoad: (panelLoad) => set({ panelLoad }),
    setReadsPage: (readsPage) => set({ readsPage }),
    clearPrefill: () => set({ prefill: null }),
    markIntroTargetSent: (key) => set((state) => ({ sentIntroTargets: { ...state.sentIntroTargets, [key]: true } })),
    closeAgent: () => set({ isOpen: false, parked: null, resumeDraft: null }),
    parkForFeedback: (parked) => set({ isOpen: false, parked }),
    forgetParked: () => set({ parked: null }),
    clearResumeDraft: () => set({ resumeDraft: null }),
    markPageUnreadable: (pageKey) =>
      set((state) => ({ unreadablePages: { ...state.unreadablePages, [pageKey]: true } })),
    updateTurns: (key, update) =>
      set((state) => {
        const chat = state.chats[key] ?? { threadId: generateUUID(), turns: [] };
        return { chats: { ...state.chats, [key]: { ...chat, turns: update(chat.turns) } } };
      }),
    resetChat: (key) => set((state) => ({ chats: { ...state.chats, [key]: { threadId: generateUUID(), turns: [] } } })),
    renewThread: (key) => {
      const threadId = generateUUID();
      const chat = get().chats[key] ?? { turns: [] };
      set((state) => ({ chats: { ...state.chats, [key]: { ...chat, threadId } } }));
      return threadId;
    },
  },
}));

/** `const openAgent = useOpenAgent(); openAgent({ context })`. */
export const useOpenAgent = () => useLabosAgentStore((s) => s.actions.openAgent);

import { create } from 'zustand';

import type {
  LabosAgentCandidateContext,
  LabosAgentChat,
  LabosAgentEntryPoint,
  LabosAgentOpenContext,
  LabosAgentSession,
  LabosAgentSurface,
  LabosAgentTurn,
} from '@/types/labos-agent.types';
import { generateUUID } from '@/utils/common.utils';

import { LABOS_AGENT_CANDIDATE_CHAT_PREFIX, LABOS_AGENT_PANEL_CHAT_KEY, labosAgentCandidateChatKey } from './constants';
import { isInPanelWindow, type LabosAgentPanelDraft, unsavedLastMessage } from './labos-agent.panel-window';
import { abortChatStream } from './labos-agent.streams';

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
  if (context.page === 'candidate') return `candidate:${context.memberUid}`;
  return context.page;
}

/** The chat the panel shows on a context: the member's one chat (LAB-3469), or the candidate's own (LAB-3783). */
export const panelChatKey = (context: LabosAgentOpenContext | null): string =>
  context?.page === 'candidate' ? labosAgentCandidateChatKey(context.memberUid) : LABOS_AGENT_PANEL_CHAT_KEY;

/** LAB-3783: the chats without those about candidates, except `keep`. A dropped chat's answer stops first. */
function withoutCandidateChats(chats: Record<string, LabosAgentChat>, keep?: string): Record<string, LabosAgentChat> {
  const dropped = Object.keys(chats).filter((key) => key.startsWith(LABOS_AGENT_CANDIDATE_CHAT_PREFIX) && key !== keep);
  if (dropped.length === 0) return chats;
  const next = { ...chats };
  for (const key of dropped) {
    abortChatStream(key);
    delete next[key];
  }
  return next;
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
  /** LAB-3749: the last activity of the chat the panel holds in this tab, in ms. `null`: none yet. */
  readonly panelActiveAt: number | null;
  /** LAB-3749: the chat stays past the 30 minutes (`holdsPanelChat`, kept up to date by `useLabosAgentPanelThread`). */
  readonly panelHeld: boolean;
  /**
   * LAB-3471: the panel already looked for the member's stored chat. LAB-3749: `openAgent` sets it back to `false`
   * when it drops a chat after 30 minutes, so the panel looks again (another tab may have an active chat).
   */
  readonly panelRestored: boolean;
  /** LAB-3749: the unsent text and mention chips of the closed panel. The next open puts them back. */
  readonly panelDraft: LabosAgentPanelDraft | null;
  /** LAB-3783: the same for the chat about the open candidate (`key`: its chat key). Memory only. */
  readonly candidateDraft: { key: string; draft: LabosAgentPanelDraft } | null;
  /** LAB-3783: the candidate open on the Candidates page, while the member may ask the agent about them. */
  readonly pageCandidate: LabosAgentCandidateContext | null;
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
   * LAB-3457: the session of the chat open on the AI agent chat page, for the agent events with `surface: 'page'`.
   * Each new or opened page chat starts one. `null` before the page shows the agent.
   */
  readonly pageSession: LabosAgentSession | null;
  readonly actions: {
    /**
     * The one "open with context" call (LAB-3298). Opens the panel on this context. S2–S5 reuse it.
     * LAB-3469: the panel's one chat comes back, with this context as the page it reads. LAB-3749: after 30 minutes
     * with no activity a closed panel opens on a fresh chat (the old one is in History).
     */
    openAgent: (options?: {
      context?: LabosAgentOpenContext | null;
      prefill?: string;
      /** LAB-3297: for the agent events. Default `corner`. */
      entryPoint?: LabosAgentEntryPoint;
      /** LAB-3429: the page under the panel is one the agent can't read. Default `false`. */
      pageLocked?: boolean;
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
    /**
     * LAB-3783: the Candidates page shows this person, or none. The chat about anyone else is dropped with its open
     * answer, and an open panel moves to this person's empty chat (or back to the member's normal chat).
     */
    setPageCandidate: (candidate: LabosAgentCandidateContext | null) => void;
    /** LAB-3469: the signed-in member changed. A different member drops the panel chat and its state, and the panel closes. */
    setPanelOwner: (uid: string | null) => void;
    /** LAB-3471 / LAB-3472: the panel chat becomes this saved thread with these turns. */
    loadPanelChat: (threadId: string, turns: LabosAgentTurn[]) => void;
    setPanelLoad: (load: LabosAgentState['panelLoad']) => void;
    /** LAB-3749: the last activity of the panel chat. `null`: an empty chat, with nothing to expire. */
    setPanelActiveAt: (activeAt: number | null) => void;
    /** LAB-3749: the chat must (not) stay past the 30 minutes. */
    setPanelHeld: (panelHeld: boolean) => void;
    /** LAB-3749: the panel looked for the member's stored chat. */
    markPanelRestored: () => void;
    /** LAB-3749: the panel closes with this in the composer. Dropped when `owner` is no longer the panel's member. */
    keepPanelDraft: (owner: string | null, draft: LabosAgentPanelDraft | null) => void;
    /** LAB-3783: the same for a candidate's chat. Text about a person who is no longer on the page is dropped. */
    keepCandidateDraft: (owner: string | null, key: string, draft: LabosAgentPanelDraft | null) => void;
    /** The chip ✕ (`false`) and "Read this page" (`true`), LAB-3302. */
    setReadsPage: (readsPage: boolean) => void;
    /** The panel calls this after it puts `prefill` in the composer. */
    clearPrefill: () => void;
    markIntroTargetSent: (key: string) => void;
    closeAgent: () => void;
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

/**
 * LAB-3749: the state of a closed panel whose chat had no activity for 30 minutes, as it opens: no chat, and a new look
 * at the stored one. `{}` when the chat stays. Unsent text stays; else the text of a last message with no saved answer.
 */
function dropOldPanelChat(state: LabosAgentState): Partial<LabosAgentState> {
  const turns = state.chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns ?? [];
  if (state.isOpen || state.panelActiveAt === null || isInPanelWindow(state.panelActiveAt)) return {};
  if (state.panelLoad?.status === 'loading' || state.panelHeld) return {};
  const chats = { ...state.chats };
  delete chats[LABOS_AGENT_PANEL_CHAT_KEY];
  return {
    chats,
    panelLoad: null,
    panelActiveAt: null,
    panelRestored: false,
    panelDraft: state.panelDraft ?? unsavedLastMessage(turns),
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
  panelActiveAt: null,
  panelHeld: false,
  panelRestored: false,
  panelDraft: null,
  candidateDraft: null,
  pageCandidate: null,
  unreadablePages: {},
  prefill: null,
  sentIntroTargets: {},
  session: null,
  pageSession: null,
  actions: {
    openAgent: ({ context = null, prefill, entryPoint = 'corner', pageLocked = false } = {}) =>
      set((state) => {
        const readsPage = !state.unreadablePages[contextKey(context)];
        // LAB-3297: a closed panel, or a new context in the open panel, starts a new dock session.
        const sameSession = state.isOpen && state.session && contextKey(state.context) === contextKey(context);
        return {
          ...dropOldPanelChat(state),
          isOpen: true,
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
    setPageCandidate: (pageCandidate) => {
      const { chats } = get();
      const key = pageCandidate ? panelChatKey(pageCandidate) : undefined;
      const kept = withoutCandidateChats(chats, key);
      set((state) => ({
        pageCandidate,
        chats: kept,
        candidateDraft: state.candidateDraft?.key === key ? state.candidateDraft : null,
        ...(state.context?.page === 'candidate' || (state.isOpen && pageCandidate)
          ? { context: pageCandidate, readsPage: true, pageLocked: false, prefill: null }
          : {}),
      }));
    },
    setPanelOwner: (uid) =>
      set((state) => {
        if (state.panelOwner === uid) return {};
        const chats = { ...withoutCandidateChats(state.chats) };
        delete chats[LABOS_AGENT_PANEL_CHAT_KEY];
        return {
          panelOwner: uid,
          chats,
          panelLoad: null,
          panelActiveAt: null,
          panelRestored: false,
          panelDraft: null,
          candidateDraft: null,
          sentIntroTargets: {},
          unreadablePages: {},
          prefill: null,
          // A chat of the member before never shows to this one, not even for a moment.
          isOpen: state.panelOwner === null ? state.isOpen : false,
        };
      }),
    loadPanelChat: (threadId, turns) =>
      set((state) => ({ chats: { ...state.chats, [LABOS_AGENT_PANEL_CHAT_KEY]: { threadId, turns } } })),
    setPanelLoad: (panelLoad) => set({ panelLoad }),
    setPanelActiveAt: (panelActiveAt) => set({ panelActiveAt }),
    setPanelHeld: (panelHeld) => set({ panelHeld }),
    markPanelRestored: () => set({ panelRestored: true }),
    keepPanelDraft: (owner, panelDraft) => set((state) => (state.panelOwner === owner ? { panelDraft } : {})),
    keepCandidateDraft: (owner, key, draft) =>
      set((state) => {
        // On a step, the panel of the last person unmounts after the store has moved to the next one.
        const isOpenPerson = state.pageCandidate !== null && panelChatKey(state.pageCandidate) === key;
        if (state.panelOwner !== owner || !isOpenPerson) return {};
        return { candidateDraft: draft && { key, draft } };
      }),
    setReadsPage: (readsPage) => set({ readsPage }),
    clearPrefill: () => set({ prefill: null }),
    markIntroTargetSent: (key) => set((state) => ({ sentIntroTargets: { ...state.sentIntroTargets, [key]: true } })),
    closeAgent: () => set({ isOpen: false }),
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

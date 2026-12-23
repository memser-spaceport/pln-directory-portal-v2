'use client';

import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import Link from 'next/link';
import { Menu } from '@base-ui-components/react/menu';
import {
  ArrowUpRight,
  Briefcase,
  CalendarBlank,
  House,
  LockSimple,
  Newspaper,
  Plus,
  User,
  UsersThree,
  X,
} from '@phosphor-icons/react';

import { useLabosAgentAnalytics } from '@/analytics/labos-agent.analytics';
import { ChatInput } from '@/components/core/husky/ChatInput';
import { AiSearchIcon } from '@/components/icons/AiSearchIcon';
import { CloseIcon } from '@/components/icons/CloseIcon';
import { DocumentIcon } from '@/components/icons';
import { useCurrentUserStore } from '@/services/auth/store';
import { useIntroRequestEligibility } from '@/services/intro-requests/hooks/useIntroRequestEligibility';
import menu from '@/components/page/home/TeamNews/components/NewsShareMenu/NewsShareMenu.module.scss';
import {
  LABOS_AGENT_CANDIDATE_TEXT,
  LABOS_AGENT_CONTEXT_TEXT,
  LABOS_AGENT_EMPTY_TEXT,
  LABOS_AGENT_HANDOFF_TEXT,
  LABOS_AGENT_MENTION_TEXT,
  LABOS_AGENT_PAGE_TEXT,
  LABOS_AGENT_PANEL_LOAD_TEXT,
  LABOS_AGENT_PROFILE_FILL,
  LABOS_AGENT_PROFILE_PROMPT,
  LABOS_AGENT_RECENT_TEXT,
} from '@/services/labos-agent/constants';
import { useLabosAgentAccess } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { useLabosAgentChat } from '@/services/labos-agent/hooks/useLabosAgentChat';
import { useLabosAgentThreads } from '@/services/labos-agent/hooks/useLabosAgentThreads';
import { useLabosAgentComposer } from '@/services/labos-agent/hooks/useLabosAgentComposer';
import { isLabosAgentMock } from '@/services/labos-agent/labos-agent.config';
import { keepInteractive } from '@/services/labos-agent/labos-agent.dialogs';
import { AI_SEARCH_HISTORY_URL, fullPageUrl } from '@/services/labos-agent/labos-agent.handoff';
import { savedThreadId } from '@/services/labos-agent/labos-agent.thread-turns';
import { replacedDraftIds } from '@/services/labos-agent/labos-agent.open-cards';
import { contextMentionKey } from '@/services/labos-agent/labos-agent.mentions';
import { loadPanelThread } from '@/services/labos-agent/labos-agent.panel-thread';
import { recentChatWhen } from '@/services/labos-agent/labos-agent.recent-chats';
import { contextKey, panelChatKey, useLabosAgentStore } from '@/services/labos-agent/store';
import type { LabosAgentCandidateContext, LabosAgentOpenContext, LabosAgentOpenPage } from '@/types/labos-agent.types';

import { LabosAgentMentionChip } from '../LabosAgentMentionChip/LabosAgentMentionChip';
import { LabosAgentMentionPicker } from '../LabosAgentMentionPicker/LabosAgentMentionPicker';
import { LabosAgentTurn } from '../LabosAgentTurn/LabosAgentTurn';

import s from './LabosAgentPanel.module.scss';

interface LabosAgentPanelProps {
  context: LabosAgentOpenContext | null;
  onClose: () => void;
  /** LAB-3302: the panel opened over the news story modal. It goes above the story's overlay. */
  overModal?: boolean;
}

type PromptTopic = keyof typeof LABOS_AGENT_EMPTY_TEXT.topics;

/** A new-chat card (prototype `AgentPrompt`). `fill`: a press puts this in the composer instead of sending `text`. */
type EmptyPrompt = { text: string; topic: PromptTopic; fill?: string };

/**
 * LAB-3473: the cards of the new chat (dock prototype). The page's own cards come first, as in the prototype
 * (`pagePrompts` before `agentPrompts`). The news story keeps its three questions, and an intro has none: its message
 * is already in the composer.
 */
function emptyPrompts(page: LabosAgentOpenPage | 'none'): EmptyPrompt[] {
  const t = LABOS_AGENT_EMPTY_TEXT;
  if (page === 'news-story') return t.storyPrompts.map((text) => ({ text, topic: 'news' }));
  if (page === 'intro') return [];
  const general: EmptyPrompt[] = [
    {
      text: LABOS_AGENT_PROFILE_PROMPT,
      topic: 'profile',
      fill: LABOS_AGENT_PROFILE_FILL,
    },
    { text: t.networkPrompt, topic: 'news' },
  ];
  return page === 'member' ? [{ text: t.memberPagePrompt, topic: 'profile' }, ...general] : general;
}

/**
 * LAB-3783: the new chat about a candidate (prototype `poolAgent.tsx` `candidatePrompts`): questions about this person
 * only, with no topic. Without a CV that the agent has read, it only drafts a message.
 */
function candidatePrompts(name: string, readsCv: boolean): string[] {
  const t = LABOS_AGENT_CANDIDATE_TEXT;
  return readsCv ? [t.skillsPrompt(name), t.draftPrompt(name), t.summaryPrompt(name)] : [t.draftPrompt(name)];
}

/** Titles before a name. The backend skips them too, for the name in a drafted message (`firstNameOf` there). */
const NAME_TITLES = /^(?:dr|mr|mrs|ms|mx|miss|prof|professor|doctor|sir|dame|rev)\.?$/i;

/** "Ada" of "Prof. Dr. Ada Lovelace". A name that is only a title stays as it is. */
function firstNameOf(candidate: LabosAgentCandidateContext): string {
  const words = candidate.label.trim().split(/\s+/);
  return words.find((word) => !NAME_TITLES.test(word)) ?? words[0];
}

/** The new chat's second line: the page's own on a story or an intro, else by role. */
function emptyLine(page: LabosAgentOpenPage | 'none', canRequestIntro: boolean): string {
  const t = LABOS_AGENT_EMPTY_TEXT;
  if (page === 'news-story') return t.lineStory;
  if (page === 'intro') return t.lineIntroPage;
  return canRequestIntro ? t.lineIntro : t.lineOther;
}

const topicStrokes = {
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** The card label's glyph (prototype `AgentTopicLabel`): news is DS `DocumentIcon`, profile the prototype's person. */
function TopicGlyph({ topic }: { topic: PromptTopic }) {
  if (topic === 'news') return <DocumentIcon width={16} height={16} aria-hidden />;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="5.5" r="3" {...topicStrokes} />
      <path d="M2.5 13.5a6.35 6.35 0 0 1 11 0" {...topicStrokes} />
    </svg>
  );
}

const PAGE_LABELS: Record<LabosAgentOpenPage, string> = {
  'news-story': 'News story',
  home: 'Home',
  intro: 'Intro request',
  member: 'Member profile',
  team: 'Team page',
  job: 'Jobs',
  profile: 'Your profile',
  events: 'Events',
  candidate: 'Candidate',
};

const contextLabel = (context: LabosAgentOpenContext | null) => {
  if (!context) return null;
  return context.label || PAGE_LABELS[context.page];
};

/** LAB-3429 Decision 4: the glyph of the page in the chip (prototype `items.tsx` `ItemGlyph`). */
function PageGlyph({ context }: { context: LabosAgentOpenContext }) {
  const p = { weight: 'regular' as const, 'aria-hidden': true };
  switch (context.page) {
    case 'news-story':
      return <Newspaper {...p} />;
    case 'team':
      return <UsersThree {...p} />;
    case 'job':
      return <Briefcase {...p} />;
    case 'events':
      return <CalendarBlank {...p} />;
    case 'member':
    case 'profile':
    case 'candidate':
      return <User {...p} />;
    case 'intro':
      return context.introTarget.type === 'team' ? <UsersThree {...p} /> : <User {...p} />;
    default:
      return <House {...p} />;
  }
}

/** The history glyph (prototype `AgentHistory` `HistoryGlyph`). */
function HistoryGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * The agent's history menu. LAB-3472: "Recent chats", the member's chats from the shared history (T1, newest first,
 * the first page), each with its title and a relative date (prototype `home-v2-agent-dock` `AgentHistoryMenu`). A row
 * loads that chat into the panel (`onOpenThread`). The list asks T1 only once the menu has opened, and only for a
 * member inside the agent gate. LAB-3429 Decision 2: the last row, "All AI agent chats ↗", opens AI agent chat in a
 * new tab with its History rail open.
 */
function AgentHistoryMenu({ onOpenThread }: { onOpenThread: (threadId: string) => void }) {
  const enabled = useLabosAgentAccess();
  const [opened, setOpened] = useState(false);
  const threads = useLabosAgentThreads({ enabled: enabled && opened });
  const now = new Date();
  return (
    <Menu.Root modal={false} onOpenChange={(open) => open && setOpened(true)}>
      <Menu.Trigger
        className={s.iconBtn}
        aria-label={LABOS_AGENT_HANDOFF_TEXT.historyTrigger}
        title={LABOS_AGENT_HANDOFF_TEXT.historyTitle}
      >
        <HistoryGlyph />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={menu.positioner} side="bottom" align="end" sideOffset={6}>
          <Menu.Popup className={clsx(menu.popup, s.historyPopup)}>
            <Menu.Group className={s.recentGroup}>
              <Menu.GroupLabel className={menu.popupTitle}>{LABOS_AGENT_RECENT_TEXT.title}</Menu.GroupLabel>
              {threads.rows.length > 0 ? (
                threads.rows.map((row) => (
                  <Menu.Item
                    key={row.threadId}
                    className={clsx(menu.item, s.recentChat)}
                    onClick={() => onOpenThread(row.threadId)}
                  >
                    <span className={s.recentChatTitle}>{row.title}</span>
                    <span className={s.recentChatWhen}>{recentChatWhen(row.updatedAt, now)}</span>
                  </Menu.Item>
                ))
              ) : threads.isError ? (
                <>
                  <p className={s.recentNote} role="status">
                    {LABOS_AGENT_RECENT_TEXT.failed}
                  </p>
                  <Menu.Item
                    className={clsx(menu.item, s.recentRetry)}
                    closeOnClick={false}
                    onClick={() => void threads.refetch()}
                  >
                    {LABOS_AGENT_RECENT_TEXT.retry}
                  </Menu.Item>
                </>
              ) : (
                <p className={s.recentNote} role="status">
                  {threads.isPending ? LABOS_AGENT_RECENT_TEXT.loading : LABOS_AGENT_RECENT_TEXT.empty}
                </p>
              )}
            </Menu.Group>
            <Menu.Separator className={s.historySeparator} />
            <Menu.Item
              className={clsx(menu.item, s.historyAiSearch)}
              onClick={() => {
                const tab = window.open(AI_SEARCH_HISTORY_URL, '_blank');
                if (tab) tab.opener = null;
              }}
              aria-label={LABOS_AGENT_HANDOFF_TEXT.historyLinkAria}
            >
              <AiSearchIcon size={16} />
              <span className={s.historyAiSearchLabel}>{LABOS_AGENT_HANDOFF_TEXT.historyLink}</span>
              <ArrowUpRight weight="bold" aria-hidden className={s.historyAiSearchArrow} />
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/**
 * The member's agent, docked on the right (home-v2-b's AgentPanel, homepage-redesign-v0-agent design). It reads the
 * page it was opened on (`context`), shows its steps, streams its answer and lists its sources. S1: answers only, no
 * writes. Phones: a full-screen sheet. From 960px: a column over the page's right edge, 600px by default and
 * resizable from 440px to 720px (LAB-3429, `LabosAgentResizeHandle`).
 *
 * LAB-3783: a candidate has a chat of their own. The panel remounts when the chat changes, so nothing typed or shown
 * for one person stays for the next.
 */
export function LabosAgentPanel(props: LabosAgentPanelProps) {
  const chatKey = panelChatKey(props.context);
  // Effects of the chat run before this one, so only the chat the panel opened with sees `false`.
  const wasShown = useRef(false);
  useEffect(() => {
    wasShown.current = true;
  }, []);
  return <PanelChat key={chatKey} chatKey={chatKey} wasShown={wasShown} {...props} />;
}

interface PanelChatProps extends LabosAgentPanelProps {
  chatKey: string;
  /** True once the panel is on the screen: a chat that replaces another leaves the focus where the member has it. */
  wasShown: RefObject<boolean>;
}

function PanelChat({ context, onClose, overModal = false, chatKey, wasShown }: PanelChatProps) {
  const candidate = context?.page === 'candidate' ? context : null;
  const {
    turns,
    busy,
    send,
    retry,
    stop,
    newChat,
    decide,
    editDraft,
    sendDraft,
    cancelDraft,
    markTextRestored,
    markMentionsRestored,
    openThread,
  } = useLabosAgentChat(context, candidate ? { key: chatKey, readsContext: true } : undefined);
  // The saved chat that loads is the member's normal one.
  const panelLoad = useLabosAgentStore((st) => (candidate ? null : st.panelLoad));
  const panelOwner = useLabosAgentStore((st) => st.panelOwner);
  const { onSourceClicked, onSourcesOpened, onOpenAiSearchClicked } = useLabosAgentAnalytics();
  const replacedDrafts = useMemo(() => replacedDraftIds(turns), [turns]);
  const prefill = useLabosAgentStore((st) => st.prefill);
  const clearPrefill = useLabosAgentStore((st) => st.actions.clearPrefill);
  const readsPage = useLabosAgentStore((st) => st.readsPage);
  const setReadsPage = useLabosAgentStore((st) => st.actions.setReadsPage);
  const pageLocked = useLabosAgentStore((st) => st.pageLocked);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const label = contextLabel(context);
  /* LAB-3302: the chip ✕ stops the page context. The empty state then talks about the network only. */
  const page = readsPage ? (context?.page ?? 'none') : 'none';
  /* The panel is client-only, so localStorage is safe to read here. */
  const [mock] = useState(() => isLabosAgentMock());
  /* S6-F18, S6-F19: the placeholder by role. LAB-3473: the new chat's line and cards too. */
  const { canRequest: canRequestIntro } = useIntroRequestEligibility();
  const firstName = useCurrentUserStore((st) => st.currentUser?.name?.trim().split(/\s+/)[0] ?? null);

  /* LAB-3749: the unsent message of the last time the panel was open. Read once: this mount owns it now. A
     candidate's chat has its own, so the text never goes from one chat to the other (LAB-3783). */
  const [draft] = useState(() => {
    const { panelDraft, candidateDraft } = useLabosAgentStore.getState();
    if (!candidate) return panelDraft;
    return candidateDraft?.key === chatKey ? candidateDraft.draft : null;
  });
  const candidateKey = candidate ? chatKey : null;
  const { keepPanelDraft, keepCandidateDraft } = useLabosAgentStore((st) => st.actions);

  /* S6 @mentions and the restore of a failed message: the composer logic the AI agent chat page shares (LAB-3457). */
  const lastTurn = turns[turns.length - 1];
  const composer = useLabosAgentComposer({
    inputRef,
    send,
    lastTurn,
    onTextRestored: markTextRestored,
    onMentionsRestored: markMentionsRestored,
    // LAB-3500: also while the chip is off, so the page shows once ("The page you are on"), not twice.
    pageKey: contextMentionKey(context),
    currentPageLabel: label && !readsPage ? label : null,
    onRestorePage: () => setReadsPage(true),
    initialChips: draft?.chips,
    // LAB-3783: the agent reads this person only (C1 ignores mentions on a candidate).
    mentions: !candidate,
  });
  const { chips, picker, setComposerText, clearMentions } = composer;

  useEffect(() => {
    if (!wasShown.current) inputRef.current?.focus();
  }, [wasShown]);

  /* S3: the caller's first message goes in the composer. The member can change it before they send. */
  const prefillKey = useRef<string | null>(candidate ? contextKey(candidate) : (draft?.prefillKey ?? null));
  /* LAB-3749: the text that the caller or a new-chat card put in the composer. */
  const prefillText = useRef<string | null>(draft?.prefillText ?? null);

  /* LAB-3749: the unsent message goes back in the composer (before the prefill below), and is kept at the close. */
  const atClose = useRef({ chips, panelOwner, lastTurn });
  useEffect(() => {
    atClose.current = { chips, panelOwner, lastTurn };
  }, [chips, panelOwner, lastTurn]);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (draft?.text) setComposerText(input, draft.text);
    return () => {
      const { chips: kept, panelOwner: owner, lastTurn: last } = atClose.current;
      const text = input.value;
      // S5-C29, S6-F17: the text (and the chips, after a mention 404) of a failed message that the panel put back is in
      // the chat too. With no change by the member, a reopen starts empty.
      const putBackChips = last?.mentionsRestored ? (last.mentions ?? []) : [];
      const putBack =
        !!(last?.textRestored || last?.mentionsRestored) &&
        text === last.message &&
        kept.length === putBackChips.length &&
        kept.every((chip, i) => chip.key === putBackChips[i].key);
      const untouched = kept.length === 0 && (!text.trim() || text === prefillText.current);
      const unsent =
        putBack || untouched
          ? null
          : { text, chips: kept, prefillKey: prefillKey.current, prefillText: prefillText.current };
      if (candidateKey) keepCandidateDraft(owner, candidateKey, unsent);
      else keepPanelDraft(owner, unsent);
    };
  }, [draft, candidateKey, setComposerText, keepPanelDraft, keepCandidateDraft]);

  useEffect(() => {
    if (prefill === null || !inputRef.current) return;
    // A second press of "Ask the agent" for the same context keeps the text that the member already typed. LAB-3469:
    // the panel is not remounted for a new context, so a press for another context (another intro target) replaces
    // the text and its mention chips, as the page chip now names that context.
    const key = contextKey(context);
    if (prefillKey.current !== key) {
      setComposerText(inputRef.current, prefill);
      clearMentions();
    } else if (!inputRef.current.value.trim()) setComposerText(inputRef.current, prefill);
    prefillKey.current = key;
    prefillText.current = prefill;
    inputRef.current.focus();
    const end = inputRef.current.value.length;
    inputRef.current.setSelectionRange(end, end);
    clearPrefill();
  }, [prefill, context, clearPrefill, setComposerText, clearMentions]);

  /*
   * Esc closes the panel from anywhere inside it. Window capture runs before `Modal`'s document capture, so Esc in the
   * panel over a news story closes the panel only, not the story.
   */
  const closePickerRef = useRef(composer.closePicker);
  useEffect(() => {
    closePickerRef.current = composer.closePicker;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !panelRef.current?.contains(document.activeElement)) return;
      // LAB-3485: an open sources list closes first, with its own Esc (focus can still be on its pill).
      if (panelRef.current.querySelector('[data-labos-agent-sources][data-popup-open]')) return;
      e.stopImmediatePropagation();
      // S6-F9: Esc closes the picker first, then the panel.
      if (closePickerRef.current()) return;
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  /* Keep the newest words in view while they arrive. */
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);

  /*
   * LAB-3457: "AI agent chat" opens this chat on the full page, in a new tab: the same thread, with nothing copied. It
   * waits for the first saved turn. The panel keeps the chat as it is.
   */
  const savedThread = savedThreadId(turns);
  const openFullPage = () => {
    if (!savedThread) return;
    onOpenAiSearchClicked(context, { questionCount: turns.filter((t) => t.savedIn === savedThread).length });
    const tab = window.open(fullPageUrl(savedThread), '_blank');
    if (tab) tab.opener = null;
  };

  const submit = (text: string) => void composer.submit(text);

  /* LAB-3473: a card with example facts puts its start in the composer; the member writes their own. */
  const fillComposer = (text: string) => {
    const input = inputRef.current;
    if (!input) return;
    setComposerText(input, text);
    prefillText.current = text;
    input.focus();
    input.setSelectionRange(text.length, text.length);
  };

  return (
    <aside
      ref={(el) => {
        panelRef.current = el;
        if (overModal) keepInteractive(el);
      }}
      data-dialog-layer
      // PostHog takes the text of a pressed button (a prompt, a follow-up) and records the screen, unless told not to.
      className={clsx(s.panel, overModal && s.overModal, candidate && 'ph-no-capture')}
      aria-label="Agent"
    >
      <header className={s.head}>
        <span className={s.headTitle}>
          <AiSearchIcon size={18} />
          Agent
          {mock && (
            <span className={s.mockLabel} title="localStorage labos-agent-api = mock">
              Mock answers
            </span>
          )}
        </span>
        <span className={s.headActions}>
          {/* LAB-3783: a chat about a candidate is not saved, so it has no full page and no history. */}
          {!candidate && (
            <>
              <button
                type="button"
                className={s.aiSearchBtn}
                aria-disabled={!savedThread}
                onClick={openFullPage}
                aria-label={LABOS_AGENT_HANDOFF_TEXT.actionAria}
                title={savedThread ? LABOS_AGENT_HANDOFF_TEXT.tooltip : LABOS_AGENT_HANDOFF_TEXT.tooltipDisabled}
              >
                <AiSearchIcon size={16} />
                <span className={s.aiSearchLabel}>{LABOS_AGENT_HANDOFF_TEXT.action}</span>
              </button>
              <AgentHistoryMenu onOpenThread={openThread} />
            </>
          )}
          {turns.length > 0 && (
            <button type="button" className={s.iconBtn} onClick={newChat} aria-label="New chat" title="New chat">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden>
                <path
                  d="M8 3H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8M11.5 2.5l2 2L8 10H6V8l5.5-5.5Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
          <button type="button" className={s.iconBtn} onClick={onClose} aria-label="Close agent" title="Close (Esc)">
            <CloseIcon />
          </button>
        </span>
      </header>

      <div ref={threadRef} className={s.thread} aria-live="polite">
        {/* LAB-3471 / LAB-3472: a saved chat that loads, or did not load. The member can still type a new message. */}
        {turns.length === 0 && panelLoad?.status === 'loading' ? (
          <p className={s.panelLoad} role="status">
            {LABOS_AGENT_PANEL_LOAD_TEXT.loading}
          </p>
        ) : turns.length === 0 && panelLoad?.status === 'error' ? (
          <div className={s.panelLoad} role="alert">
            <p>{LABOS_AGENT_PAGE_TEXT.loadFailed}</p>
            <button
              type="button"
              className={s.panelLoadRetry}
              onClick={() => panelOwner && void loadPanelThread(panelLoad.threadId, panelOwner)}
            >
              {LABOS_AGENT_PAGE_TEXT.loadRetry}
            </button>
          </div>
        ) : turns.length === 0 && candidate ? (
          <CandidateEmpty candidate={candidate} onPrompt={submit} />
        ) : turns.length === 0 ? (
          <div className={s.empty}>
            <h2 className={s.hello}>{LABOS_AGENT_EMPTY_TEXT.greeting(firstName)}</h2>
            <p className={s.helloSub}>{emptyLine(page, canRequestIntro)}</p>
            <ul className={s.prompts}>
              {emptyPrompts(page).map((p) => (
                <li key={p.text}>
                  <button
                    type="button"
                    className={s.prompt}
                    onClick={() => (p.fill ? fillComposer(p.fill) : submit(p.text))}
                  >
                    {/* The topic is for the eye. The card's name is its question, the message it sends. */}
                    <span className={s.promptTopic} aria-hidden>
                      <TopicGlyph topic={p.topic} />
                      {LABOS_AGENT_EMPTY_TEXT.topics[p.topic]}
                    </span>
                    {p.text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          turns.map((t, i) => (
            <div key={t.id} className={s.turnPair}>
              <div className={s.userTurn}>{t.message}</div>
              {/* S6-F20: fixed text above the first answer of a chat that reads no page and no item. */}
              {i === 0 && t.readsNothing && t.status !== 'error' && (
                <p className={s.noContext}>{LABOS_AGENT_MENTION_TEXT.noContext}</p>
              )}
              <LabosAgentTurn
                turn={t}
                busy={busy}
                aboutCandidate={!!candidate}
                onFollowUp={submit}
                onRetry={retry}
                onDecide={(turnId, proposalId, decision) => void decide(turnId, proposalId, decision)}
                onDraftEdit={editDraft}
                onDraftSend={(turnId, draftId) => void sendDraft(turnId, draftId)}
                onDraftCancel={cancelDraft}
                replacedDrafts={replacedDrafts}
                onSourceClick={(sourceType, position) => onSourceClicked(context, { sourceType, position })}
                onSourcesOpen={(sourceCount) => onSourcesOpened(context, { sourceCount })}
              />
            </div>
          ))
        )}
      </div>

      <div className={s.foot}>
        {composer.pickerProps && <LabosAgentMentionPicker {...composer.pickerProps} />}
        <div className={s.chipRow} role="group" aria-label="What the agent reads">
          {/* LAB-3429 Decision 4: the page slot. Attached, removed (dashed, one press adds it back) or locked. */}
          {context && label && readsPage && (
            <span
              className={clsx(s.pageChip, candidate && s.pageChipFixed)}
              title={`The agent reads ${label} with every question`}
            >
              <PageGlyph context={context} />
              <span className={s.pageChipKicker}>{LABOS_AGENT_CONTEXT_TEXT.attached}</span>
              {context.page === 'news-story' ? (
                <Link
                  href={`/?news=${encodeURIComponent(context.newsUid)}`}
                  className={s.pageChipLabel}
                  title="The agent reads this story. Open the story."
                >
                  {label}
                </Link>
              ) : (
                <span className={s.pageChipLabel}>{label}</span>
              )}
              {/* LAB-3783: this chat is about the candidate, so there is no chat without them. */}
              {!candidate && (
                <button
                  type="button"
                  className={s.pageChipRemove}
                  aria-label={`Stop reading ${label}`}
                  title="Stop reading this page"
                  onClick={() => {
                    setReadsPage(false);
                    inputRef.current?.focus();
                  }}
                >
                  <X weight="bold" />
                </button>
              )}
            </span>
          )}
          {context && label && !readsPage && (
            <button
              type="button"
              className={s.pageAddBack}
              onClick={() => setReadsPage(true)}
              aria-label={`Let the agent read ${label} again`}
              title={`Let the agent read ${label} again`}
            >
              <PageGlyph context={context} />
              <span className={s.pageChipKicker}>{LABOS_AGENT_CONTEXT_TEXT.removed}</span>
              <span className={s.pageChipLabel}>{label}</span>
              <Plus weight="bold" aria-hidden className={s.pageAddPlus} />
            </button>
          )}
          {!context && pageLocked && (
            <span className={clsx(s.pageChip, s.pageChipLocked)} title={LABOS_AGENT_CONTEXT_TEXT.lockedTitle}>
              <LockSimple weight="regular" aria-hidden />
              <span className={s.pageChipLabel}>{LABOS_AGENT_CONTEXT_TEXT.locked}</span>
            </span>
          )}
          {chips.map((chip) => (
            <LabosAgentMentionChip key={chip.key} chip={chip} onRemove={composer.removeChip} />
          ))}
          {!candidate && (
            <button
              type="button"
              className={s.mentionAdd}
              aria-label="Add context"
              aria-expanded={picker?.mode === 'plus'}
              disabled={composer.limitReached}
              title={LABOS_AGENT_MENTION_TEXT.addTooltip}
              onClick={composer.togglePlus}
            >
              +
            </button>
          )}
        </div>
        <ChatInput
          ref={inputRef}
          className={s.composer}
          rows={1}
          maxLength={2000}
          placeholder={
            candidate
              ? LABOS_AGENT_CANDIDATE_TEXT.placeholder(firstNameOf(candidate))
              : canRequestIntro
                ? LABOS_AGENT_MENTION_TEXT.placeholderIntro
                : LABOS_AGENT_MENTION_TEXT.placeholderOther
          }
          aria-label="Message the agent"
          // S6-F9: in `@` mode the composer controls the picker (ARIA combobox).
          {...composer.comboboxProps}
          onTextSubmit={() => submit(inputRef.current?.value ?? '')}
          onStopStreaming={stop}
          isLoadingObject={busy}
          hideHintWhenEmpty
          onChange={(e) => composer.readMention(e.currentTarget)}
          onKeyDown={composer.onComposerKeyDown}
        />
      </div>
    </aside>
  );
}

/** LAB-3783: the new chat about a candidate, in the place of "Hi <name>, what can I do for you?". */
function CandidateEmpty({
  candidate,
  onPrompt,
}: {
  candidate: LabosAgentCandidateContext;
  onPrompt: (text: string) => void;
}) {
  const t = LABOS_AGENT_CANDIDATE_TEXT;
  const name = firstNameOf(candidate);
  const intro = candidate.readsCv ? t.introCv : candidate.hasCv ? t.introCvUnread : t.introNoCv;
  return (
    <div className={s.empty}>
      <h2 className={s.hello}>{t.greeting(name)}</h2>
      <p className={s.helloSub}>{intro(name)}</p>
      <ul className={s.prompts}>
        {candidatePrompts(name, candidate.readsCv).map((text) => (
          <li key={text}>
            <button type="button" className={s.prompt} onClick={() => onPrompt(text)}>
              {text}
            </button>
          </li>
        ))}
      </ul>
      <p className={s.notSaved}>{t.notSaved}</p>
    </div>
  );
}

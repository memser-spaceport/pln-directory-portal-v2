import type { LabosAgentMentionChip, LabosAgentTurn } from '@/types/labos-agent.types';

import { LABOS_AGENT_PANEL_WINDOW_MS } from './constants';

/*
 * LAB-3749: the panel keeps its chat for 30 minutes since the last activity: a message sent, an answer finished, or a
 * chat opened from History. `openAgent` (the store) checks it when a closed panel opens, never while it is open.
 * The store loads on every page, so keep this file light: `holdsPanelChat` lives with the card rules (`open-cards`).
 */

/** What the member had in the composer when the panel closed. In memory only: a reload drops it. */
export interface LabosAgentPanelDraft {
  text: string;
  chips: LabosAgentMentionChip[];
  /** The `contextKey` of the prefill in the composer, so a press for the same target keeps the member's words. */
  prefillKey: string | null;
  /** The text the app put in the composer. Unchanged and with no chips, it is not the member's unsent text. */
  prefillText: string | null;
}

/**
 * True while a chat with this last activity stays. A time a little in the future (the clock went back) still counts;
 * one 30 minutes or more ahead does not, so a wrong clock never keeps a chat for longer than an hour.
 */
export const isInPanelWindow = (activeAt: number, now = Date.now()): boolean =>
  Math.abs(now - activeAt) < LABOS_AGENT_PANEL_WINDOW_MS;

/** The last message, when its answer failed or was stopped: it is not in History, so its text goes to the composer. */
export function unsavedLastMessage(turns: LabosAgentTurn[]): LabosAgentPanelDraft | null {
  const last = turns[turns.length - 1];
  if (!last || last.savedIn) return null;
  return { text: last.message, chips: last.mentions ?? [], prefillKey: null, prefillText: null };
}

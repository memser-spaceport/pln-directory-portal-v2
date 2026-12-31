export const AI_SEARCH_RETURN_KEY = 'ai-search-return';
export const REOPEN_HEADER_SEARCH_EVENT = 'reopen-header-search';
/** The header search is the phone sheet below 960px (tablet-landscape) and the popover under the field above it. */
export const DESKTOP_SEARCH_FROM = 960;
export const AI_SEARCH_HISTORY_PARAM = 'history';
export const HEADER_SEARCH_OPEN_PARAM = 'searchState';
/**
 * LAB-3493: `?from=search` on an `/ai-search` URL marks a chat the header search opened. Only such a chat shows "Back
 * to search". The URL keeps it for that chat (a reload too); New chat, History, the agent drawer and the navbar open
 * URLs without it.
 */
export const AI_SEARCH_FROM_PARAM = 'from';
export const AI_SEARCH_FROM_SEARCH = 'search';
/**
 * LAB-3429: localStorage, `<prefix><threadId>`: the questions the agent hands over to a new thread (a JSON array of
 * strings). The new tab reads it once and removes it, then asks the questions one at a time. localStorage, not
 * sessionStorage: a tab opened with no opener gets no copy of the opener's sessionStorage.
 */
export const AI_SEARCH_PENDING_QUESTIONS_KEY_PREFIX = 'ai-search-pending-questions:';

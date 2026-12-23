/** The open stream of each chat, by its store key. Module scope, so a stream outlives the panel and Stop still works. */
export const chatStreams = new Map<string, AbortController>();

/** Stops the open stream of a chat, if any (LAB-3469: before the panel chat of one member is dropped). */
export function abortChatStream(key: string): void {
  chatStreams.get(key)?.abort();
  chatStreams.delete(key);
}

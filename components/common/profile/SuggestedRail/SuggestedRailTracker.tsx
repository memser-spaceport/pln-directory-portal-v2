'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import { useProfileSuggestionsAnalytics, type ProfileSuggestionKind } from '@/analytics/profile-suggestions.analytics';
import { authStatus } from '@/components/core/login/utils/authStatus';
import { useCurrentUserStore } from '@/services/auth/store';

/** The share of the rail that must be in the viewport to count as a view. */
export const RAIL_VIEW_THRESHOLD = 0.5;

/** The time at the threshold without a break. A page load can show the rail, then move it down: not a view. */
export const RAIL_VIEW_DWELL_MS = 1000;

/** The links that count as a suggestion click. `SuggestedRail` marks only the name links. */
export const SUGGESTION_LINK = 'a[data-suggestion-link]';

/**
 * Profile pages that sent their view on this page load. The member page has a desktop copy and a phone copy of the
 * rail, and a client navigation to the same profile keeps this module.
 */
const viewedRails = new Set<string>();

/**
 * The root layout gives the server's `userInfo` cookie to `StoreInitializer`, so the store holds the server answer.
 * Before the store fills, read the same cookie, so an early event does not count a member as signed out.
 */
function isSignedIn() {
  const { isHydrated, currentUser } = useCurrentUserStore.getState();
  return Boolean((isHydrated ? currentUser : authStatus.getUserInfo())?.uid);
}

/**
 * The view and click events of `SuggestedRail` (LAB-3798). The rail stays a server component and its links stay in the
 * HTML: this child adds an empty hidden marker and watches the rail around it.
 *
 * A copy that CSS hides does not intersect, so only the visible copy sends `profile-suggestions-viewed`, after
 * `RAIL_VIEW_DWELL_MS` at the threshold. A click goes out at once and does not wait for the view. A click on a
 * marked name link sends `profile-suggestion-clicked`. The Follow button is not a marked link, so it sends nothing.
 */
export function SuggestedRailTracker({ kind, itemCount }: { kind: ProfileSuggestionKind; itemCount: number }) {
  const markerRef = useRef<HTMLSpanElement>(null);
  const { onProfileSuggestionsViewed, onProfileSuggestionClicked } = useProfileSuggestionsAnalytics();

  const sendView = useEffectEvent(() => {
    const key = `${kind}:${window.location.pathname}`;
    if (viewedRails.has(key)) return;
    viewedRails.add(key);
    onProfileSuggestionsViewed({ kind, item_count: itemCount, is_authenticated: isSignedIn() });
  });

  const sendClick = useEffectEvent((position: number) => {
    onProfileSuggestionClicked({ kind, position, item_count: itemCount, is_authenticated: isSignedIn() });
  });

  useEffect(() => {
    const rail = markerRef.current?.parentElement;
    if (!rail || typeof IntersectionObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(timer);
      timer = undefined;
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // A batch can include a drop below the threshold and a return.
          if (!entry.isIntersecting || entry.intersectionRatio < RAIL_VIEW_THRESHOLD) stop();
          else
            timer ??= setTimeout(() => {
              observer.disconnect();
              sendView();
            }, RAIL_VIEW_DWELL_MS);
        }
      },
      { threshold: RAIL_VIEW_THRESHOLD },
    );
    observer.observe(rail);
    return () => {
      stop();
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const rail = markerRef.current?.parentElement;
    if (!rail) return;
    const onClick = (event: MouseEvent) => {
      // A middle click opens the profile in a new tab. It sends `auxclick`, not `click`.
      if (event.type === 'auxclick' && event.button !== 1) return;
      const link = (event.target as Element | null)?.closest?.(SUGGESTION_LINK);
      if (!link || !rail.contains(link)) return;
      const position = Array.from(rail.querySelectorAll(SUGGESTION_LINK)).indexOf(link);
      if (position >= 0) sendClick(position);
    };
    rail.addEventListener('click', onClick);
    rail.addEventListener('auxclick', onClick);
    return () => {
      rail.removeEventListener('click', onClick);
      rail.removeEventListener('auxclick', onClick);
    };
  }, []);

  return <span ref={markerRef} hidden />;
}

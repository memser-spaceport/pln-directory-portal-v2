import { usePostHog } from 'posthog-js/react';

import { PROFILE_SUGGESTIONS_ANALYTICS_EVENTS } from '@/utils/constants';

export type ProfileSuggestionKind = 'member' | 'team';

type RailEvent = {
  kind: ProfileSuggestionKind;
  item_count: number;
  is_authenticated: boolean;
};

/**
 * The suggestion rail on member and team profiles (LAB-3798). These events send no member fields, no names and no
 * uids: PostHog links each event to the person.
 */
export const useProfileSuggestionsAnalytics = () => {
  const postHog = usePostHog();

  const capture = (eventName: string, eventParams: Record<string, unknown>) => {
    try {
      if (!postHog?.capture) return;
      postHog.capture(eventName, eventParams);
    } catch (e) {
      console.error(e);
    }
  };

  // The client starts after the first paint. A capture before that is lost, and a rail near the top is seen early.
  const captureWhenLoaded = (eventName: string, eventParams: Record<string, unknown>) => {
    if ((postHog as { __loaded?: boolean } | undefined)?.__loaded === false) {
      void import('@/providers/analytics-provider').then(() => capture(eventName, eventParams));
      return;
    }
    capture(eventName, eventParams);
  };

  const onProfileSuggestionsViewed = (args: RailEvent) => {
    captureWhenLoaded(PROFILE_SUGGESTIONS_ANALYTICS_EVENTS.VIEWED, {
      kind: args.kind,
      item_count: args.item_count,
      is_authenticated: args.is_authenticated,
    });
  };

  const onProfileSuggestionClicked = (args: RailEvent & { position: number }) => {
    captureWhenLoaded(PROFILE_SUGGESTIONS_ANALYTICS_EVENTS.CLICKED, {
      kind: args.kind,
      position: args.position,
      item_count: args.item_count,
      is_authenticated: args.is_authenticated,
    });
  };

  return { onProfileSuggestionsViewed, onProfileSuggestionClicked };
};

import { useEffect, useRef } from 'react';

import type { AllEventsItem } from '@/services/events/all-events.types';
import { useAllEventsFilterStore } from '@/services/events/all-events-filters.store';

import { pastLinkParams } from './utils/pastLinkParams';

interface Input {
  enabled: boolean;
  pastItems: AllEventsItem[];
}

export function usePastLinkLanding(input: Input) {
  const { enabled, pastItems } = input;
  const decided = useRef(false);
  const visitorChanged = useRef(false);

  // Subscribed after the address sync has read the link into the store (its layout effect runs first), so only the
  // visitor's own tab, view or filter changes count.
  useEffect(
    () =>
      useAllEventsFilterStore.subscribe(() => {
        visitorChanged.current = true;
      }),
    [],
  );

  useEffect(() => {
    if (decided.current || !enabled) {
      return;
    }

    decided.current = true;
    // The address, not the store: on the first commit the store can still hold a previous visit's params.
    const next = visitorChanged.current ? null : pastLinkParams(new URLSearchParams(window.location.search), pastItems);

    if (!next) {
      return;
    }

    // In place: a Back step to Live & upcoming would land on the same link and switch again.
    window.history.replaceState(null, '', `${window.location.pathname}?${next}${window.location.hash}`);
    useAllEventsFilterStore.getState().setAllParams(next);
  }, [enabled, pastItems]);
}

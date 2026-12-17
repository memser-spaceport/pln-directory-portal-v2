'use client';

import { createContext, useContext } from 'react';

import { focusAreaColor } from '@/services/events/focus-areas';

/**
 * The focus areas the All Events page is filtered to (LAB-3540 section 2). A multi-area event takes the colour of a
 * filtered area, else its first one. The page provides it once, so the list, calendar, map and covers agree.
 * Empty outside the page.
 */
const FocusPrefer = createContext<string[]>([]);

export const FocusPreferProvider = FocusPrefer.Provider;

/** The focus area codes the page is filtered to; empty when none or outside the page. */
export function useFocusPreferred(): string[] {
  return useContext(FocusPrefer);
}

/** An event's colour on the page: a filtered area first, else its first area; grey with none. */
export function useFocusColor(codes: string[]): string {
  return focusAreaColor(codes, useFocusPreferred());
}

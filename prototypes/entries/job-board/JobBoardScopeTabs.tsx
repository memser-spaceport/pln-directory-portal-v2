'use client';

import { useEffect } from 'react';

import { Tabs } from '@/components/ui/tabs/Tabs';

import { useMockJobsFilterStore } from './mockJobsFilterStore';

export const SCOPE_PARAM = 'scope';
export const SCOPE_APPLIED = 'applied';
export const SCOPE_SAVED = 'saved';

const ALL_TAB = 'All';
const APPLIED_TAB = 'Applied';
const SAVED_TAB = 'Saved';

interface Props {
  /** How many roles the viewer has applied to this session. Drives the count and,
   *  at zero, whether the tab is worth offering at all. */
  appliedCount: number;
  /**
   * How many roles the viewer has saved. **Present = the board has saving**
   * (the `saving` entry); absent and the strip is the All / Applied pair it
   * always was. Between All and Applied, because the three read as a funnel —
   * everything, then what you kept, then what you sent — and Peerlist,
   * Wellfound and Mercor all put Saved in that position.
   */
  savedCount?: number;
}

/**
 * COPY-SIMPLIFY of production `TeamsScopeTabs` (the teams listing's All /
 * Following strip): the same `Tabs` component, the same `variant="secondary"`,
 * the same `count` on the second tab, the same scroll-to-top on switch, wired to
 * the mock jobs filter store instead of the team one. A scope tab on a listing
 * page already has a pattern here, so this is that pattern with a different
 * second scope.
 *
 * **What the second scope is, and what it isn't.** This file used to hold an
 * All / New pair keyed on a `posted=new` param. It was never rendered — the
 * board shipped without it — and it stays unrendered: "new" is already on every
 * row as the green `● New` badge, so a tab for it would be a second way to say
 * something the list says in place. Applied is the opposite case. Nothing on an
 * unfiltered board tells you which of thirteen roles you have already gone for
 * without reading all thirteen rows, and that is precisely the question someone
 * returning to a job board asks first.
 *
 * **There was a third scope — Manage listings — and it is gone.** It held a
 * lead's own listings in every state, on the team-Asks "Archived Asks" model,
 * so that All could stay identical for a lead and a stranger. That bought a
 * second surface for a handful of rare actions. Now a lead's own listings sit
 * on All, in their team's card, and the owner's controls ride each row as a
 * ⋯ menu — see `ListingMenu`. The one thing All shows a lead that it shows no
 * one else is their own not-yet-live rows, marked with a status pill.
 *
 * **The scope lives in the filter store**, like `followingOnly` does on teams,
 * so Clear All puts you back on the whole board along with everything else you
 * had narrowed rather than leaving one narrowing behind that nothing undoes.
 *
 * In production that store mirrors the URL, so the scope would also be
 * shareable and survive a reload. It does neither here: `mockJobsFilterStore` is
 * a module-level `URLSearchParams` with no address-bar sync, which is the one
 * thing it simplifies away. Worth knowing before anyone reviews this by pasting
 * a link.
 *
 * **Rendered only when signed in**, which is production's rule too (`TeamList`
 * wraps `TeamsScopeTabs` in `isLoggedIn`). A logged-out visitor cannot have
 * applied to anything, so the tab could only ever open an empty list — an offer
 * with nothing behind it.
 */
export function JobBoardScopeTabs({ appliedCount, savedCount }: Props) {
  const { params, setParam } = useMockJobsFilterStore();

  const scope = params.get(SCOPE_PARAM);
  const hasSaved = savedCount !== undefined;
  const activeTab = scope === SCOPE_APPLIED ? APPLIED_TAB : scope === SCOPE_SAVED && hasSaved ? SAVED_TAB : ALL_TAB;

  useEffect(() => {
    // Avoid a jarring near-empty view when switching into a shorter tab mid-scroll.
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const onTabClick = (tab: string) => {
    if (tab === activeTab) return;
    setParam(SCOPE_PARAM, tab === APPLIED_TAB ? SCOPE_APPLIED : tab === SAVED_TAB ? SCOPE_SAVED : undefined);
  };

  return (
    <Tabs
      label="Jobs to show"
      variant="secondary"
      activeTab={activeTab}
      onTabClick={onTabClick}
      tabs={[
        { name: ALL_TAB },
        /* Same count rule as Applied: left off at zero, the tab itself stays. */
        ...(hasSaved ? [{ name: SAVED_TAB, count: savedCount > 0 ? savedCount : undefined }] : []),
        /* `count` rather than a badge, which is production's own choice for
           Following. At zero the count is left off instead of rendering "(0)":
           the tab still opens and says for itself that there is nothing there,
           and a nought beside a label reads as a defect rather than as a fact.
           The tab itself stays — it is how you find your way back after
           applying, and one that appeared the moment you first applied would
           move the toolbar under the reader at the least welcome time. */
        { name: APPLIED_TAB, count: appliedCount > 0 ? appliedCount : undefined },
      ]}
    />
  );
}

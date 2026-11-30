import { create } from 'zustand';

/**
 * The LabOS-wide feedback drawer (LAB-2879). One drawer is mounted for the app
 * (`GlobalFeedback` in the root layout); every door to it — the floating button,
 * the (?) menu's Give feedback, `?dialog=giveFeedback` — opens it through here,
 * so only one is ever open.
 */
interface FeedbackDrawerState {
  readonly open: boolean;
  /**
   * LAB-3467: the drawer is the Feedback tab of the agent slot, so the agent panel and the drawer show the
   * Agent | Feedback tabs in their headers. `GlobalFeedback` sets it: a member with agent access whose feedback
   * button shows, on a page with the corner.
   */
  readonly slotTabs: boolean;
  readonly actions: {
    openDrawer: () => void;
    closeDrawer: () => void;
    setSlotTabs: (slotTabs: boolean) => void;
  };
}

export const useFeedbackDrawerStore = create<FeedbackDrawerState>((set) => ({
  open: false,
  slotTabs: false,
  actions: {
    openDrawer: () => set({ open: true }),
    closeDrawer: () => set({ open: false }),
    setSlotTabs: (slotTabs) => set({ slotTabs }),
  },
}));

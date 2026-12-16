import { create } from 'zustand';

interface MembersListRequestState {
  /**
   * The tracked-params key (`toTrackedParamsKey`) of the last URL the filter sync wrote, so the server is rendering it.
   * The loader clears it once the list for that key arrives (or on mount, when the list already matches the filters), and
   * the filter sync when the URL changes, so an old write never counts as a new request.
   */
  requestedKey: string | null;
  setRequestedKey: (key: string | null) => void;
}

/**
 * Which filter set the members list has been asked for. The URL follows the filter store 700 ms later, so the
 * loader dims at the store change but times its skeleton from this request (LAB-3650).
 */
export const useMembersListRequest = create<MembersListRequestState>((set) => ({
  requestedKey: null,
  setRequestedKey: (requestedKey) => set({ requestedKey }),
}));

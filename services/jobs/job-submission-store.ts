import { create } from 'zustand';

import type { JobSubmissionItem } from './job-submissions';

export interface FixedSubmissionTeam {
  uid: string;
  name: string;
}

interface SubmitRoleState {
  open: boolean;
  fixedTeam: FixedSubmissionTeam | null;
  editing: JobSubmissionItem | null;
  /** Set after a create, so the board can scroll to the team and open the drawer. */
  submitted: JobSubmissionItem | null;
  actions: {
    openCreate: (fixedTeam?: FixedSubmissionTeam | null) => void;
    openEdit: (item: JobSubmissionItem) => void;
    close: () => void;
    noteSubmitted: (item: JobSubmissionItem, focus?: boolean) => void;
    clearSubmitted: () => void;
  };
}

export const useSubmitRoleStore = create<SubmitRoleState>((set) => ({
  open: false,
  fixedTeam: null,
  editing: null,
  submitted: null,
  actions: {
    openCreate: (fixedTeam = null) => set({ open: true, fixedTeam, editing: null }),
    openEdit: (editing) =>
      set({
        open: true,
        editing,
        fixedTeam: { uid: editing.teamUid, name: editing.teamName },
      }),
    close: () => set({ open: false, fixedTeam: null, editing: null }),
    noteSubmitted: (submitted, focus = true) =>
      set({ open: false, fixedTeam: null, editing: null, submitted: focus ? submitted : null }),
    clearSubmitted: () => set({ submitted: null }),
  },
}));

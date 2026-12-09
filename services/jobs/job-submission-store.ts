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
  actions: {
    openCreate: (fixedTeam?: FixedSubmissionTeam | null) => void;
    openEdit: (item: JobSubmissionItem) => void;
    close: () => void;
  };
}

export const useSubmitRoleStore = create<SubmitRoleState>((set) => ({
  open: false,
  fixedTeam: null,
  editing: null,
  actions: {
    openCreate: (fixedTeam = null) => set({ open: true, fixedTeam, editing: null }),
    openEdit: (editing) =>
      set({
        open: true,
        editing,
        fixedTeam: { uid: editing.teamUid, name: editing.teamName },
      }),
    close: () => set({ open: false, fixedTeam: null, editing: null }),
  },
}));

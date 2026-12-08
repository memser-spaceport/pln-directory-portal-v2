import { create } from 'zustand';

import type { JobSubmissionItem } from './job-submissions';

export interface FixedSubmissionTeam {
  uid: string;
  name: string;
}

interface SubmitRoleState {
  open: boolean;
  successOpen: boolean;
  fixedTeam: FixedSubmissionTeam | null;
  editing: JobSubmissionItem | null;
  actions: {
    openCreate: (fixedTeam?: FixedSubmissionTeam | null) => void;
    openEdit: (item: JobSubmissionItem) => void;
    close: () => void;
    showSuccess: () => void;
    closeSuccess: () => void;
  };
}

export const useSubmitRoleStore = create<SubmitRoleState>((set) => ({
  open: false,
  successOpen: false,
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
    showSuccess: () => set({ open: false, successOpen: true, editing: null }),
    closeSuccess: () => set({ successOpen: false }),
  },
}));

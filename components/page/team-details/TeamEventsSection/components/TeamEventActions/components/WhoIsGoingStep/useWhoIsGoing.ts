import { useState } from 'react';

import { toast } from '@/components/core/ToastContainer';
import { useTeamEventAttendance } from '@/services/events/hooks/useTeamEventAttendance';
import { useSaveTeamEventAttendance } from '@/services/events/hooks/useSaveTeamEventAttendance';

import { savedText } from './utils/savedText';
import { toggleUid } from './utils/toggleUid';
import { hasChanges } from './utils/hasChanges';

interface Input {
  teamUid: string;
  eventUid: string;
  eventName: string;
  isOpen: boolean;
  onSaved: () => void;
}

export function useWhoIsGoing(input: Input) {
  const { teamUid, eventUid, eventName, isOpen, onSaved } = input;

  const attendance = useTeamEventAttendance({ teamUid, eventUid, enabled: isOpen });
  const saveAttendance = useSaveTeamEventAttendance();
  // Null until the first toggle: the loaded list is the selection until then.
  const [picked, setPicked] = useState<string[] | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const loaded = attendance.data?.memberUids;
  const lockedUids = attendance.data?.lockedUids ?? [];
  const checked = picked ?? loaded ?? [];

  const toggle = (uid: string) => {
    if (lockedUids.includes(uid)) {
      return;
    }
    setSaveFailed(false);
    setPicked(toggleUid(checked, uid));
  };

  const save = () => {
    setSaveFailed(false);
    saveAttendance.mutate(
      { teamUid, eventUid, memberUids: checked },
      {
        onSuccess: (saved) => {
          toast.success(savedText({ eventName, added: saved.added.length, removed: saved.removed.length }));
          onSaved();
        },
        onError: () => setSaveFailed(true),
      },
    );
  };

  return {
    members: attendance.data?.members ?? [],
    checked,
    lockedUids,
    toggle,
    save,
    saveFailed,
    isSaving: saveAttendance.isPending,
    isLoading: attendance.isLoading,
    isLoadError: attendance.isError,
    isChanged: !!loaded && hasChanges(loaded, checked),
  };
}

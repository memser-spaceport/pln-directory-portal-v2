import { useState } from 'react';

import type { UpcomingEvent } from '@/services/events/hooks/useUpcomingEvents';
import { useIsSavingTeamEventAttendance } from '@/services/events/hooks/useIsSavingTeamEventAttendance';

import type { AttendanceStep } from './types';

export function useAttendanceFlow() {
  const isSaving = useIsSavingTeamEventAttendance();
  const [isOpen, setIsOpen] = useState(false);
  // The step and event outlive a close, so the dialog keeps its content while it animates out.
  const [step, setStep] = useState<AttendanceStep>('pick');
  const [event, setEvent] = useState<UpcomingEvent | null>(null);

  const openPicker = () => {
    setStep('pick');
    setIsOpen(true);
  };

  const pick = (_: string, picked: UpcomingEvent) => {
    setEvent(picked);
    setStep('who');
  };

  const finish = () => setIsOpen(false);

  const close = () => {
    if (!isSaving) {
      finish();
    }
  };

  return { isOpen, step, event, isSaving, openPicker, pick, close, finish };
}

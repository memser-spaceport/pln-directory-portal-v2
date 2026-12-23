import { toast as toastify } from 'react-toastify';

import { toast } from '@/components/core/ToastContainer';

import s from './SubscribedToast.module.scss';

let shown = 0;

/**
 * Toasts "You're subscribed to <name>.", then what that gives (`calendarTexts().toast`), if anything, with Show on All
 * Events (LAB-3705), as the prototype's FollowToast. Show closes the toast. `s.toast` keeps it, Show and the ✕ on a
 * phone's screen.
 */
export function toastSubscribed({
  name,
  notice,
  onShow,
}: {
  name: string;
  notice: string | null;
  onShow?: () => void;
}) {
  const text = (
    <>
      You&apos;re subscribed to <strong>{name}</strong>.{notice && ` ${notice}`}
    </>
  );
  if (!onShow) {
    toast.success(text, { className: s.toast });
    return;
  }
  shown += 1;
  const toastId = `calendar-subscribed-${shown}`;
  const show = () => {
    toastify.dismiss(toastId);
    onShow();
  };
  toast.success(
    <div className={s.withAction}>
      <span>{text}</span>
      <button type="button" className={s.action} onClick={show}>
        Show
      </button>
    </div>,
    { toastId, className: s.toast },
  );
}

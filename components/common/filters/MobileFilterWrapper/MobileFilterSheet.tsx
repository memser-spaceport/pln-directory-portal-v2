import React, { ReactNode } from 'react';
import { useSwipeable } from 'react-swipeable';

import { Dialog } from '@base-ui-components/react/dialog';

import { Button } from '@/components/common/Button';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { CloseIcon } from '@/components/icons';

import s from './MobileFilterWrapper.module.scss';

export interface MobileFilterSheetProps {
  open: boolean;
  /** Base UI's open changes: the backdrop press and Escape close the sheet through it. */
  onOpenChange: (open: boolean) => void;
  /** The ✕ and a swipe down: called before the sheet closes (`onOpenChange(false)`), e.g. for a close event. */
  onDismiss?: () => void;
  /** The footer's "Clear filters". */
  onClearFilters?: () => void;
  /** The footer's "Apply filters": called before the sheet closes, e.g. for the page's show-results event. */
  onApply?: () => void;
  children: ReactNode;
}

/**
 * The phone filter sheet (a centred dialog from 768px) with its backdrop, motion, swipe-down close and the shared body
 * lock (LAB-3650). `MobileFilterWrapper` opens it from its Filters bar; a page with its own Filters button (Projects,
 * LAB-3653) opens it directly.
 */
export function MobileFilterSheet({
  open,
  onOpenChange,
  onDismiss,
  onClearFilters,
  onApply,
  children,
}: MobileFilterSheetProps) {
  // body is the page's scroller, so Base UI's own modal lock (on html) leaves the
  // page free to scroll behind the sheet (a wheel over body's scrollbar). The
  // sheet takes the shared counted body lock instead, and the dialog runs with
  // modal="trap-focus": focus stays trapped, html is never touched, and the
  // full-screen backdrop takes every outside press (it alone closes the sheet).
  useBodyScrollLock(open);

  const dismiss = () => {
    onDismiss?.();
    onOpenChange(false);
  };

  const swipeHandlers = useSwipeable({ onSwipedDown: dismiss });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal="trap-focus">
      <Dialog.Portal>
        <Dialog.Backdrop className={s.dialogBackdrop} />
        <Dialog.Popup className={s.dialogPopup}>
          <div className={s.dialogHandle} {...swipeHandlers} />
          <div className={s.dialogHeader} {...swipeHandlers}>
            <Dialog.Title className={s.dialogTitle}>Filters</Dialog.Title>
            <button className={s.dialogClose} onClick={dismiss}>
              <CloseIcon />
            </button>
          </div>
          <div className={s.dialogContent}>{children}</div>
          <div className={s.dialogFooter}>
            <Button
              style="border"
              onClick={() => {
                onClearFilters?.();
              }}
            >
              Clear filters
            </Button>

            <Button
              onClick={() => {
                onApply?.();
                onOpenChange(false);
              }}
            >
              Apply filters
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

'use client';

import { Menu } from '@base-ui-components/react/menu';
import clsx from 'clsx';
import { ReactNode, useEffect, useRef, useState } from 'react';

import { EditIcon } from '@/components/icons';
// Same menu chrome as the team-news ⋯ (`news-shared/NewsPostMenu`), so the
// proposed menu differs from today's in exactly one row.
import menu from '@/components/page/home/TeamNews/components/NewsShareMenu/NewsShareMenu.module.scss';
import lm from '../job-board/ListingMenu.module.scss';
import { DeleteIcon } from '../job-board/icons';
import { DotsIcon } from '../news-shared/icons';

import s from './MicrointeractionsPrototype.module.scss';

/* ------------------------------------------------------------------------- */
/* 2 · Text swap                                                              */
/* ------------------------------------------------------------------------- */

export type SwapItem = { key: string; node: ReactNode };

/**
 * Every label sits in the same grid cell, so the cell is always as wide as the
 * widest one: the button never changes width when its label does. Labels before
 * the active one rest above, labels after it rest below, so moving forward
 * slides up and moving back slides down.
 */
export function TextSwap({
  items,
  active,
  align = 'center',
}: {
  items: SwapItem[];
  active: string;
  align?: 'center' | 'start';
}) {
  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.key === active),
  );
  return (
    <span className={clsx(s.swap, align === 'start' && s.swapStart)}>
      {items.map((item, i) => (
        <span
          key={item.key}
          className={s.swapItem}
          data-pos={i === activeIdx ? 'active' : i < activeIdx ? 'before' : 'after'}
          aria-hidden={i !== activeIdx}
        >
          {item.node}
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------------- */
/* 3 · Chevron morph                                                          */
/* ------------------------------------------------------------------------- */

/** A › at rest; on hover or focus its shaft draws in and it becomes a →. */
export function ArrowMorph() {
  return (
    <svg className={s.arrow} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path className={s.arrowShaft} d="M3 8h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        className={s.arrowHead}
        d="M8.5 4.5 12 8l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------------- */
/* 4 · Hold to confirm                                                        */
/* ------------------------------------------------------------------------- */

export const HOLD_MS = 1200;
/** A release sooner than this reads as a click: the row explains itself. */
const TAP_MS = 250;

/**
 * The team-news ⋯ with its Remove row turned into a hold. Holding fills the row
 * left to right; letting go early drains it. A plain click does nothing
 * destructive and changes the label to "Hold to remove", so a person who
 * expected the old behaviour learns the new one on the spot. Enter or Space
 * held down works the same way for keyboard users.
 */
export function HoldToRemoveMenu({
  title,
  posterName,
  onEdit,
  onRemove,
}: {
  title: string;
  posterName: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [holding, setHolding] = useState(false);
  const [hinted, setHinted] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const startedAt = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const start = () => {
    if (timer.current !== undefined) return;
    startedAt.current = Date.now();
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      setOpen(false);
      onRemove();
    }, HOLD_MS);
  };

  const cancel = () => {
    if (timer.current === undefined) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
    if (Date.now() - startedAt.current < TAP_MS) setHinted(true);
  };

  const isHoldKey = (key: string) => key === 'Enter' || key === ' ';

  return (
    <Menu.Root
      modal={false}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          cancel();
          setHinted(false);
        }
      }}
    >
      <Menu.Trigger className={clsx(menu.iconTrigger, lm.trigger)} aria-label={`Actions for “${title}”`}>
        <DotsIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={menu.positioner} side="bottom" align="end" sideOffset={6}>
          <Menu.Popup className={menu.popup}>
            <div className={menu.popupTitle}>Posted by {posterName}</div>
            <Menu.Item className={menu.item} onClick={onEdit}>
              <EditIcon width={14} height={14} />
              Edit
            </Menu.Item>
            <Menu.Item
              closeOnClick={false}
              className={clsx(menu.item, lm.danger, s.holdItem)}
              data-holding={holding || undefined}
              aria-label="Remove. Hold to confirm."
              onPointerDown={(e) => {
                if (e.button === 0) start();
              }}
              onPointerUp={cancel}
              onPointerLeave={cancel}
              onPointerCancel={cancel}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (!isHoldKey(e.key)) return;
                e.preventDefault();
                if (!e.repeat) start();
              }}
              onKeyUp={(e) => {
                if (isHoldKey(e.key)) cancel();
              }}
            >
              <span className={s.holdFill} aria-hidden="true" />
              <DeleteIcon />
              <TextSwap
                align="start"
                active={holding ? 'holding' : hinted ? 'hint' : 'rest'}
                items={[
                  { key: 'rest', node: 'Remove' },
                  { key: 'hint', node: 'Hold to remove' },
                  { key: 'holding', node: 'Removing…' },
                ]}
              />
            </Menu.Item>
            {/* What the confirm dialog used to say, moved to where the choice is made. */}
            <p className={s.holdCaption}>Takes it off the team page and the feed.</p>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

'use client';

/**
 * The "Get started" guide: a module in Home's rail for a new member, four tasks that tick as they are done.
 *
 * Statement: a new member sees what this network can do for them as four things to try, each one press
 * from its first step, and each ticks itself when it's actually done, however they got there (the
 * button, the agent, Ask AI on a card, a Follow in the rail).
 *
 * Rules (Mobbin: Langdock's sidebar "Get started", Searchable / Navan accordions, Apollo's progress):
 *   - One open row at a time: the first one not done. Its body is one sentence and one press.
 *   - A done row is a tick and its title in the tertiary ink; it doesn't open. Done rows never untick
 *     (unfollowing a team doesn't take the step back).
 *   - When a task ticks, the next open one opens.
 *   - The count and the bar say how far; the bar is green, like the ticks: green means done here.
 *   - All done: the title says so, and ✕ is the way out. ✕ is there from the start, since the guide is
 *     an offer, not a gate.
 *   - Lives in the rail card as its first module (lesson 51: no tint of its own); on phones, where the
 *     rail stacks under the feed, the same module stands above the feed as its own card.
 *
 * Motion (user 2026-12-07: "improve dropdown animation with microinteractions.dev"): the site's FAQ panel
 * study, its numbers verbatim.
 *   - ONE grey panel behind the rows slides to the open row instead of each row painting its own fill.
 *   - Moving between rows: 300ms cubic-bezier(0.64, 0, 0.2, 1), panel and both bodies on one clock.
 *     Opening from none / closing the last: 240ms cubic-bezier(0.23, 1, 0.32, 1). A change that lands
 *     while the panel is still moving retargets on the 0.23 curve, so it starts at speed.
 *   - Heights animate `height` (never max-height or scaleY); the card does not chase a min-height.
 *   - Outgoing text: 140ms, opacity → 0, translateY 6px, blur 3px, cubic-bezier(0.215, 0.61, 0.355, 1).
 *     Incoming text: 210ms from 6px back and blurred, delayed so it lands with the height.
 *   - The chevron turns 180° on the same clock (CSS vars set before each change).
 *   - The panel fades out only in the second half of a close, so it doesn't vanish before it shrinks.
 *   - Reduced motion: everything jumps; the new body's text fades in over 150ms, nothing else moves.
 *
 * Mechanism, not drawn: in production it shows only to members who joined in the last 30 days, one
 * guide per member, and a dismissed or finished guide stays gone.
 */

import clsx from 'clsx';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

import { Button } from '@/components/common/Button';
import { CheckIcon } from '@/components/icons/CheckIcon';
import { ChevronDownIcon } from '@/components/icons/ChevronDownIcon';
import { CloseIcon } from '@/components/icons/CloseIcon';
import rail from '@/components/page/home/TeamNews/components/NewsRail/NewsRail.module.scss';

import type { Task, TaskId } from './mocks';
import s from './OnboardingChecklist.module.scss';

/* ---------- microinteractions.dev FAQ panel timings ---------- */

const EASE_MOVE = 'cubic-bezier(0.64, 0, 0.2, 1)';
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_TEXT_OUT = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
const MOVE_MS = 300;
const EDGE_MS = 240;
const TEXT_IN_MS = 210;
const TEXT_OUT_MS = 140;
const REDUCED_TEXT_MS = 150;

type Motion = { dur: number; ease: string };

const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function GetStartedGuide({
  tasks,
  done,
  onAction,
  onDismiss,
  className,
}: {
  tasks: Task[];
  done: Set<TaskId>;
  onAction: (task: Task) => void;
  onDismiss: () => void;
  className?: string;
}) {
  const firstOpen = tasks.find((t) => !done.has(t.id))?.id ?? null;
  const [open, setOpen] = useState<TaskId | null>(firstOpen);

  /* A tick moves the open row on to the next task not done. */
  const doneCount = done.size;
  const prevCount = useRef(doneCount);
  useEffect(() => {
    if (doneCount > prevCount.current) setOpen(firstOpen);
    prevCount.current = doneCount;
  }, [doneCount, firstOpen]);

  /* One clock per change, decided in render so the rows and the panel read the same one. */
  const prevOpen = useRef(open);
  const panelBusy = useRef(false);
  const moving = prevOpen.current !== null && open !== null && prevOpen.current !== open;
  const motion: Motion =
    prevOpen.current === open
      ? { dur: EDGE_MS, ease: EASE_OUT }
      : moving
        ? { dur: MOVE_MS, ease: panelBusy.current ? EASE_OUT : EASE_MOVE }
        : { dur: EDGE_MS, ease: EASE_OUT };

  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Partial<Record<TaskId, HTMLLIElement | null>>>({});
  const bodyRefs = useRef<Partial<Record<TaskId, HTMLDivElement | null>>>({});

  /** Where the panel rests for a row once every height has settled. */
  const restingFor = (id: TaskId, collapsing: TaskId | null) => {
    const li = rowRefs.current[id]!;
    const head = li.firstElementChild as HTMLElement;
    const inner = bodyRefs.current[id]?.firstElementChild as HTMLElement | undefined;
    const ids = tasks.map((t) => t.id);
    const shrink =
      collapsing && collapsing !== id && ids.indexOf(collapsing) < ids.indexOf(id)
        ? (bodyRefs.current[collapsing]?.offsetHeight ?? 0)
        : 0;
    return { top: li.offsetTop - shrink, height: head.offsetHeight + (inner?.offsetHeight ?? 0) };
  };

  const place = (top: number, height: number, opacity: number) => {
    const p = panelRef.current!;
    p.style.transform = `translateY(${top}px)`;
    p.style.height = `${height}px`;
    p.style.opacity = String(opacity);
  };

  /* The panel: snap on mount, slide on every change. Runs after the rows' own effects have started
     their height animations, so offsetHeight reads the frame they start from. */
  const mounted = useRef(false);
  useLayoutEffect(() => {
    const p = panelRef.current;
    const prev = prevOpen.current;
    prevOpen.current = open;
    if (!p) return;

    if (!mounted.current || prefersReduced()) {
      mounted.current = true;
      p.getAnimations().forEach((a) => a.cancel());
      if (open) {
        const r = restingFor(open, null);
        place(r.top, r.height, 1);
      } else place(0, 0, 0);
      return;
    }
    if (prev === open) return;

    /* From wherever it is now, mid-animation included. */
    const cs = getComputedStyle(p);
    const from = {
      top: new DOMMatrixReadOnly(cs.transform === 'none' ? undefined : cs.transform).m42,
      height: parseFloat(cs.height) || 0,
      opacity: parseFloat(cs.opacity),
    };
    p.getAnimations().forEach((a) => a.cancel());

    let to: { top: number; height: number; opacity: number };
    let opacity: number[];
    let offsets: (number | null)[] = [null, null];
    if (open) {
      const r = restingFor(open, prev);
      to = { ...r, opacity: 1 };
      if (prev === null) {
        /* From nothing: grow out of the row's own head. */
        const head = rowRefs.current[open]!.firstElementChild as HTMLElement;
        from.top = r.top;
        from.height = head.offsetHeight;
        opacity = [0, 1];
      } else opacity = [from.opacity, 1];
    } else {
      /* Closing the last one: shrink to its head, fade only in the second half. */
      const head = rowRefs.current[prev!]?.firstElementChild as HTMLElement | undefined;
      to = { top: from.top, height: head?.offsetHeight ?? 0, opacity: 0 };
      opacity = [from.opacity, from.opacity, 0];
      offsets = [0, 0.5, 1];
    }

    place(to.top, to.height, to.opacity);
    panelBusy.current = true;
    const frames: Keyframe[] = opacity.map((o, i) => {
      const t = opacity.length === 2 ? i : i / 2;
      return {
        ...(offsets[i] != null ? { offset: offsets[i]! } : {}),
        transform: `translateY(${from.top + (to.top - from.top) * t}px)`,
        height: `${from.height + (to.height - from.height) * t}px`,
        opacity: o,
      };
    });
    /* Only the ends of transform/height matter; the middle frame exists for opacity's 0.5 hold. */
    if (frames.length === 3) {
      delete frames[1].transform;
      delete frames[1].height;
    }
    const a = p.animate(frames, { duration: motion.dur, easing: motion.ease });
    a.onfinish = () => {
      panelBusy.current = false;
      if (open) {
        const r = restingFor(open, null);
        place(r.top, r.height, 1);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* Widths change line wraps; the panel follows when nothing is moving. */
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (panelBusy.current || !prevOpen.current || !rowRefs.current[prevOpen.current]) return;
      const r = restingFor(prevOpen.current, null);
      place(r.top, r.height, 1);
    });
    ro.observe(list);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = tasks.length;
  const doneN = tasks.filter((t) => done.has(t.id)).length;
  const allDone = doneN === total;

  return (
    <section className={clsx(rail.railCard, s.guide, className)} aria-label="Get started">
      <div className={s.head}>
        <h3 className={clsx(rail.railTitle, s.title)}>{allDone ? 'You’re all set' : 'Get started'}</h3>
        <span className={s.count}>
          {doneN} of {total}
        </span>
        <button type="button" className={s.close} onClick={onDismiss} aria-label="Hide the Get started guide">
          <CloseIcon />
        </button>
      </div>

      <div
        className={s.track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={doneN}
        aria-label="Tasks done"
      >
        <span className={s.fill} style={{ ['--done' as string]: doneN / total }} />
      </div>

      <div
        ref={listRef}
        className={s.listWrap}
        style={{ ['--gs-dur' as string]: `${motion.dur}ms`, ['--gs-ease' as string]: motion.ease } as CSSProperties}
      >
        <div ref={panelRef} className={s.panel} aria-hidden />
        <ol className={s.list}>
        {tasks.map((t) => (
          <Row
            key={t.id}
            task={t}
            isDone={done.has(t.id)}
            isOpen={!done.has(t.id) && open === t.id}
            motion={motion}
            onToggle={() => setOpen((cur) => (cur === t.id ? null : t.id))}
            onAction={() => onAction(t)}
            liRef={(el) => {
              rowRefs.current[t.id] = el;
            }}
            bodyRef={(el) => {
              bodyRefs.current[t.id] = el;
            }}
          />
        ))}
        </ol>
      </div>
    </section>
  );
}

function Row({
  task: t,
  isDone,
  isOpen,
  motion,
  onToggle,
  onAction,
  liRef,
  bodyRef,
}: {
  task: Task;
  isDone: boolean;
  isOpen: boolean;
  motion: Motion;
  onToggle: () => void;
  onAction: () => void;
  liRef: (el: HTMLLIElement | null) => void;
  bodyRef: (el: HTMLDivElement | null) => void;
}) {
  /* The body stays mounted while it closes, then leaves. */
  const [shown, setShown] = useState(isOpen);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  /* Compared, not counted: StrictMode runs mount effects twice, and the first open row mustn't animate. */
  const wasOpen = useRef(isOpen);

  useLayoutEffect(() => {
    if (wasOpen.current === isOpen) return;
    wasOpen.current = isOpen;
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) {
      if (!isOpen) setShown(false);
      return;
    }
    wrap.getAnimations().forEach((a) => a.cancel());
    inner.getAnimations().forEach((a) => a.cancel());
    const reduced = prefersReduced();

    if (isOpen) {
      setShown(true);
      if (reduced) {
        inner.animate({ opacity: [0, 1] }, { duration: REDUCED_TEXT_MS, easing: EASE_OUT });
        return;
      }
      const h = inner.offsetHeight;
      wrap.animate({ height: ['0px', `${h}px`] }, { duration: motion.dur, easing: motion.ease });
      inner.animate(
        {
          opacity: [0, 1],
          transform: ['translateY(-6px)', 'translateY(0)'],
          filter: ['blur(3px)', 'blur(0)'],
        },
        { duration: TEXT_IN_MS, delay: Math.max(0, motion.dur - TEXT_IN_MS), easing: EASE_OUT, fill: 'backwards' },
      );
    } else {
      if (reduced) {
        setShown(false);
        return;
      }
      const h = wrap.offsetHeight;
      inner.animate(
        { opacity: [1, 0], transform: ['translateY(0)', 'translateY(6px)'], filter: ['blur(0)', 'blur(3px)'] },
        { duration: TEXT_OUT_MS, easing: EASE_TEXT_OUT, fill: 'forwards' },
      );
      const a = wrap.animate({ height: [`${h}px`, '0px'] }, { duration: motion.dur, easing: motion.ease, fill: 'forwards' });
      a.onfinish = () => setShown(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const bodyId = `gs-body-${t.id}`;
  const showBody = isOpen || shown;

  return (
    <li ref={liRef} className={clsx(s.row, isOpen && s.rowOpen, isDone && s.rowDone)}>
      {isDone ? (
        <div className={s.rowHead}>
          <span className={clsx(s.tick, s.tickDone)} aria-hidden>
            <CheckIcon width={10} height={10} />
          </span>
          <span className={s.rowTitle}>{t.title}</span>
          <span className={s.srOnly}>Done</span>
        </div>
      ) : (
        <button type="button" className={s.rowHead} aria-expanded={isOpen} aria-controls={bodyId} onClick={onToggle}>
          <span className={s.tick} aria-hidden />
          <span className={s.rowTitle}>{t.title}</span>
          <ChevronDownIcon className={s.chevron} aria-hidden />
        </button>
      )}
      {showBody && (
        <div
          id={bodyId}
          role="region"
          aria-label={t.title}
          ref={(el) => {
            wrapRef.current = el;
            bodyRef(el);
          }}
          className={s.rowBodyWrap}
          inert={!isOpen}
        >
          <div ref={innerRef} className={s.rowBody}>
            <p className={s.rowText}>{t.body}</p>
            <Button size="xs" style="fill" variant="primary" onClick={onAction}>
              {t.cta}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

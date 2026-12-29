import { useLayoutEffect, useState, type RefObject } from 'react';

const GAP = 8;
/** On the tight line, a first chip with less than this (or than its own width) says too little of its label. */
const MIN_CHIP_WIDTH = 88;

interface Input {
  /** The row the chips sit on. */
  rowRef: RefObject<HTMLElement | null>;
  /** Hidden copies at full width, in order: every chip, "+N", "Clear all" (0 wide where the styles hide it). */
  rulerRef: RefObject<HTMLElement | null>;
  labels: string[];
  hasClearAll: boolean;
  /** One line with the count: "Clear all" gives its room to the chips, and with no room for one chip none shows. */
  isTight: boolean;
  isEnabled: boolean;
}

interface Fit {
  chips: number;
  clearAll: boolean;
}

/**
 * How many chips fit on one line beside "+N" and "Clear all". `isMeasured` is false in the render between a change of
 * the chips and its measurement, whose result is still the old one.
 */
export function useChipFit(input: Input) {
  const { rowRef, rulerRef, labels, hasClearAll, isTight, isEnabled } = input;
  const key = JSON.stringify([labels, hasClearAll, isTight]);
  const count = labels.length;
  const [measured, setMeasured] = useState<{ key: string; fit: Fit }>({
    key: '',
    fit: { chips: count, clearAll: true },
  });

  useLayoutEffect(() => {
    const row = rowRef.current;
    const ruler = rulerRef.current;
    if (!isEnabled || !row || !ruler) return;

    const measure = () => {
      const widths = [...ruler.children].map((child) => (child as HTMLElement).offsetWidth);
      const fit = fitChips({
        chipWidths: widths.slice(0, count),
        moreWidth: widths[count],
        clearAllWidth: hasClearAll ? widths[count + 1] : 0,
        room: row.clientWidth,
        isTight,
      });
      setMeasured((now) =>
        now.key === key && now.fit.chips === fit.chips && now.fit.clearAll === fit.clearAll ? now : { key, fit },
      );
    };

    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(row);
    return () => observer?.disconnect();
  }, [rowRef, rulerRef, key, count, hasClearAll, isTight, isEnabled]);

  return {
    fit: isEnabled ? Math.min(measured.fit.chips, count) : count,
    hasRoomForClearAll: !isEnabled || !isTight || measured.fit.clearAll,
    isMeasured: !isEnabled || !count || measured.key === key,
  };
}

interface FitInput {
  chipWidths: number[];
  moreWidth: number;
  clearAllWidth: number;
  room: number;
  isTight: boolean;
}

function fitChips(input: FitInput): Fit {
  const { chipWidths, moreWidth, clearAllWidth, room, isTight } = input;
  const clearAll = clearAllWidth ? clearAllWidth + GAP : 0;
  const chipRoom = isTight ? room : room - clearAll;

  let used = 0;
  let chips = 0;
  while (chips < chipWidths.length) {
    const next = used + chipWidths[chips] + (chips ? GAP : 0);
    const isLast = chips === chipWidths.length - 1;
    if (next + (isLast ? 0 : moreWidth + GAP) > chipRoom) break;
    used = next;
    chips += 1;
  }

  if (chips) {
    const more = chips < chipWidths.length ? moreWidth + GAP : 0;
    return { chips, clearAll: used + more + clearAll <= room };
  }

  // One chip still shows, its label shortened, so a filter is not only a number. The tight line can be too short for it.
  const firstRoom = room - (chipWidths.length > 1 ? moreWidth + GAP : 0);
  const isReadable = firstRoom >= Math.min(MIN_CHIP_WIDTH, chipWidths[0] ?? 0);
  return { chips: isTight && !isReadable ? 0 : 1, clearAll: false };
}

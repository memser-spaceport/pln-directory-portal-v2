'use client';

import clsx from 'clsx';
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { hostImage } from '@/services/events/event-hosts';
import type { EventFormRowLink, HostSuggestion } from '@/services/events/event-submission.types';
import { useHostSuggestions } from '@/services/events/hooks/useEventSubmission';

import { useDismiss } from './useDismiss';
import v from './VenueField.module.scss';
import h from './HostNameField.module.scss';

const SUGGEST_DELAY_MS = 300;

/** The props a host name input needs to work as the combobox of the suggestion list. */
export interface HostNameComboboxProps {
  role: 'combobox';
  'aria-autocomplete': 'list';
  'aria-expanded': boolean;
  'aria-controls': string;
  'aria-activedescendant'?: string;
  /** The row's own message (`describedBy`) and the "Linked to …" hint, whichever show. */
  'aria-describedby'?: string;
  autoComplete: 'off';
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onFocus: () => void;
  onBlur: () => void;
}

/** A host row: its name and the profile it is linked to, if any. */
export interface HostRow {
  name: string;
  link: EventFormRowLink;
}

interface Props {
  /** The name in the field. */
  value: string;
  /** The profile the row is linked to: its picture shows in the field (`picture`), and the input says so. */
  link: EventFormRowLink;
  /**
   * The id of the row's message while it shows. The input is described by it and by the "Linked to …" hint, so a
   * screen reader reads both: an `aria-describedby` passed to an input replaces the one it would have had.
   */
  describedBy?: string;
  /**
   * The form's other host rows. A suggestion is left out when a row is linked to that member or team, or when an
   * unlinked row has its name (trimmed, any case). A namesake linked to another profile stays.
   */
  exclude: HostRow[];
  /** The list's accessible name. */
  listLabel: string;
  /** A suggestion was picked: the row takes its name and links to it. */
  onPick: (suggestion: HostSuggestion) => void;
  /**
   * The input: spread `combobox` on it, call `onType` with the text after each edit, and show `picture` (the linked
   * profile's, 20px; null when the row is not linked) inside the field, before the text.
   */
  children: (combobox: HostNameComboboxProps, onType: (text: string) => void, picture: ReactNode) => ReactNode;
}

const key = (name: string) => name.trim().toLowerCase();
const linkKey = (link: { kind: string; uid: string }) => `${link.kind}-${link.uid}`;

/** The grey line under a suggestion's name: "Team" for a team, else the member's team, else "Member". */
const secondLine = (suggestion: HostSuggestion) =>
  suggestion.kind === 'team' ? 'Team' : (suggestion.team ?? 'Member');

/**
 * A host or co-host name with directory members and teams suggested while a person types (LAB-3655). The combobox
 * works as the venue's (VenueField): a 300 ms pause before asking, only the answer for the text in the field, arrows,
 * Enter and Escape, a pointer that moves the one highlight, and a press that keeps the focus in the field. A pick fills
 * the name and links the row to that member or team (the caller keeps the link; any edit of the name clears it); the
 * email stays as it is, and any text can still be sent. No list while the lookup is empty, loading or failed.
 */
export function HostNameField({ value, link, describedBy, exclude, listLabel, onPick, children }: Props) {
  const id = useId();
  const listId = `${id}-host-suggestions`;
  const hintId = `${id}-host-link`;
  const optionId = (index: number) => `${id}-host-suggestion-${index}`;
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // The last edit (a new object each time) and the text the suggestions are asked for: that edit, once typing paused.
  const [typed, setTyped] = useState<{ text: string } | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!typed) return;
    const timer = setTimeout(() => setQuery(typed.text.trim()), SUGGEST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  const { data, isPlaceholderData } = useHostSuggestions(query);
  // Only the answer for the text in the field is listed, never one for an earlier text.
  const current = query !== '' && query === value.trim() && !isPlaceholderData;
  // The same profile picked in another row is left out, and so is a name typed there; a namesake is not.
  const takenLinks = new Set(exclude.flatMap((row) => (row.link ? [linkKey(row.link)] : [])));
  const takenNames = new Set(exclude.flatMap((row) => (row.link ? [] : [key(row.name)])).filter(Boolean));
  const suggestions = current
    ? (data ?? []).filter((suggestion) => !takenLinks.has(linkKey(suggestion)) && !takenNames.has(key(suggestion.name)))
    : [];
  const expanded = open && suggestions.length > 0;
  const activeIndex = expanded && active < suggestions.length ? active : -1;
  // What the list shows; a highlight or a hover leaves it as it is.
  const shown = expanded ? suggestions.map((suggestion) => `${suggestion.kind}-${suggestion.uid}`).join(' ') : '';

  // A new set of suggestions starts at the top, not at the scroll the last set was left at.
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [shown]);

  const close = useCallback(() => {
    setOpen(false);
    setActive(-1);
  }, []);
  // A press outside the field and its list, or Escape, closes the list.
  useDismiss(box, expanded, close);

  // The lookup itself is off under 2 characters (useHostSuggestions).
  const onType = (text: string) => {
    setOpen(true);
    setActive(-1);
    setTyped({ text });
  };

  // The list empties with the query: no suggestion shows for the picked name, even when the field is focused again.
  const pick = (suggestion: HostSuggestion) => {
    setQuery('');
    onPick(suggestion);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const from = activeIndex === -1 && step === -1 ? 0 : activeIndex;
      const next = (from + step + suggestions.length) % suggestions.length;
      // Rendered at once, so the row exists even when the key opens the list again.
      flushSync(() => {
        setOpen(true);
        setActive(next);
      });
      // aria-activedescendant moves no focus, so the list does not follow on its own. Keys only: a pointer that moves
      // the highlight must never scroll the list under it.
      // Instant: the list inherits the page's smooth scroll, which settles short of a tall row.
      document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      // Picks the highlighted name; the form is never sent from here.
      event.preventDefault();
      pick(suggestions[activeIndex]);
    } else if (event.key === 'Escape' && expanded) {
      // useDismiss closes the list; the key goes no further.
      event.preventDefault();
    }
  };

  const combobox: HostNameComboboxProps = {
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': expanded,
    'aria-controls': listId,
    'aria-activedescendant': activeIndex >= 0 ? optionId(activeIndex) : undefined,
    // No key with nothing to describe: an undefined key would still replace the description `FormField` gives.
    ...((describedBy || link) && { 'aria-describedby': [describedBy, link && hintId].filter(Boolean).join(' ') }),
    autoComplete: 'off',
    onKeyDown,
    onFocus: () => setOpen(true),
    onBlur: close,
  };

  // The linked profile's picture, as in the list: a member's photo round, a team's logo square, else the generated mark.
  const picture = link ? (
    <img
      className={clsx(h.linkedPicture, link.kind === 'member' && h.pictureMember)}
      src={link.image || getDefaultAvatar(value.trim())}
      alt=""
      width={20}
      height={20}
      data-linked={link.kind}
    />
  ) : null;

  return (
    <div ref={box} className={clsx(v.box, h.field)}>
      {children(combobox, onType, picture)}
      {link && (
        <span id={hintId} className={h.srOnly}>
          Linked to {value.trim()}&apos;s profile
        </span>
      )}
      <ul
        ref={list}
        id={listId}
        className={clsx(v.list, h.list)}
        role="listbox"
        aria-label={listLabel}
        hidden={!expanded}
        // Chrome puts a list that scrolls in the Tab order; Tab from the field must go on to the next field instead.
        tabIndex={-1}
        // A press anywhere in the list (a row, its padding, its scrollbar) keeps the focus in the input, so a row's
        // press lands before the list closes and the list stays open.
        onMouseDown={(event) => event.preventDefault()}
      >
        {expanded &&
          suggestions.map((suggestion, index) => (
            <li
              key={`${suggestion.kind}-${suggestion.uid}`}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              className={clsx(v.option, h.option, index === activeIndex && v.optionActive)}
              data-kind={suggestion.kind}
              // A moving pointer takes the one highlight, so a hovered row and a keyboard row are never both lit. Only a
              // real move: a key that scrolls a row under a resting pointer fires mouseover alone and must keep its row.
              onMouseMove={() => setActive(index)}
              onClick={() => pick(suggestion)}
            >
              <img
                className={clsx(h.picture, suggestion.kind === 'member' && h.pictureMember)}
                src={hostImage({ name: suggestion.name, match: suggestion })}
                alt=""
                width={24}
                height={24}
              />
              <span className={h.text}>
                <span className={h.name}>{suggestion.name}</span>
                {/* A real space for screen readers and copying; the flex column draws none. */}{' '}
                <span className={h.secondary}>{secondLine(suggestion)}</span>
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

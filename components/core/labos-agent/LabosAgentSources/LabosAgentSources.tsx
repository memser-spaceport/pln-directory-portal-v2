'use client';

import { Popover } from '@base-ui-components/react/popover';
import { useRouter } from 'next/navigation';
import { type MouseEvent, useState } from 'react';

import { ArrowUpRightIcon } from '@/components/icons';
import { sourceRefKind, sourceRefLabel, sourceRefLink } from '@/services/labos-agent/labos-agent.sources';
import type { LabosAgentSourceRef } from '@/types/labos-agent.types';

import s from './LabosAgentSources.module.scss';

interface LabosAgentSourcesProps {
  /** The C1 refs, in the C1 order. */
  sourceRefs: LabosAgentSourceRef[];
  /** The web pages after `visibleWebSources`: they follow the refs. */
  webSources: string[];
  /** LAB-3297: the member opened a source. `position` 1 is the first row. */
  onSourceClick?: (sourceType: 'labos' | 'web', position: number) => void;
  /** LAB-3485: the member opened the list. `sourceCount` is the number of rows, the number on the pill. */
  onOpen?: (sourceCount: number) => void;
}

interface Row {
  key: string;
  href?: string;
  external: boolean;
  title: string;
  meta: string;
  kind: 'labos' | 'web';
}

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** A plain left click, with no key that asks the browser for a new tab or window. */
const isPlainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** The mark of a row: the first letter of its title, else of its label ("Web", "Team"). The refs carry no picture. */
const markOf = (row: Row) => (row.title.trim() || row.meta).charAt(0);

/**
 * LAB-3485: the answer's sources as one pill, "N sources" with the marks of the first 3, and the full list in a
 * popover. Ported from the reviewed prototype (`prototypes/entries/ai-mode-results/proposed/SourcesButton.tsx` over the
 * `ai-search/AnswerSources` chrome). N is always the number of rows in the list.
 */
export function LabosAgentSources({ sourceRefs, webSources, onSourceClick, onOpen }: LabosAgentSourcesProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const rows: Row[] = [
    ...sourceRefs.map((ref, i): Row => {
      const { href, external } = sourceRefLink(ref);
      const label = sourceRefLabel(ref);
      return { key: `ref-${i}`, href, external, title: label.title, meta: label.meta, kind: sourceRefKind(ref) };
    }),
    ...webSources.map(
      (url): Row => ({ key: `web-${url}`, href: url, external: true, title: domainOf(url), meta: 'Web', kind: 'web' }),
    ),
  ];

  if (rows.length === 0) return null;

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) onOpen?.(rows.length);
  };

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      {/* The marker lets the panel's Esc leave an open list to the popover (LabosAgentPanel). */}
      <Popover.Trigger className={s.pill} data-labos-agent-sources="">
        <span className={s.stack} aria-hidden="true">
          {rows.slice(0, 3).map((row) => (
            <span key={row.key} className={s.mark}>
              {markOf(row)}
            </span>
          ))}
        </span>
        {rows.length} {rows.length === 1 ? 'source' : 'sources'}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className={s.positioner} side="top" align="start" sideOffset={6}>
          <Popover.Popup className={s.popup}>
            <Popover.Title className={s.title}>Sources</Popover.Title>
            <ul className={s.list}>
              {rows.map((row, i) => (
                <li key={row.key}>
                  <a
                    className={s.row}
                    href={row.href}
                    {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    onClick={(e) => {
                      onSourceClick?.(row.kind, i + 1);
                      // D1: a LabOS link opens with the client router, so the page does not reload and the chat stays.
                      if (row.href && !row.external && isPlainClick(e)) {
                        e.preventDefault();
                        setOpen(false);
                        router.push(row.href);
                      }
                    }}
                  >
                    <span className={s.mark} aria-hidden="true">
                      {markOf(row)}
                    </span>
                    <span className={s.text}>
                      <span className={s.rowTitle}>{row.title}</span>
                      <span className={s.origin}>{row.meta}</span>
                    </span>
                    <ArrowUpRightIcon className={s.out} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

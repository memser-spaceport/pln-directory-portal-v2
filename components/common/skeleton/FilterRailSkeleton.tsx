import { ReactNode } from 'react';
import { clsx } from 'clsx';

import panel from '@/components/common/filters/FiltersSidePanel/FiltersSidePanel.module.scss';
import section from '@/components/common/filters/FilterSection/FilterSection.module.scss';

import { Bone, Sweep } from './Skeleton';
import s from './FilterRailSkeleton.module.scss';

export type RailBlock =
  /** A field label, one or two lines. */
  | { kind: 'label'; width: number; lines?: 1 | 2 }
  /** A search field. */
  | { kind: 'input' }
  /** Checkbox rows: 32px apart, or 49px apart with an expand arrow (a focus-area tree). */
  | { kind: 'rows'; widths: number[]; tree?: boolean }
  /** A label with a switch at its end. */
  | { kind: 'toggle'; width: number };

export interface RailSection {
  /** The section's height in the real rail, so the next section starts where the real one does. */
  height: number;
  /** The title's width; none for a section with no title (the search heading the Event contributors rail). */
  titleWidth?: number;
  blocks: RailBlock[];
}

function Block({ block }: { block: RailBlock }) {
  switch (block.kind) {
    case 'label':
      return (
        <div className={s.label} style={{ height: (block.lines ?? 1) * 20 }}>
          <Bone width={block.width} height={12} />
          {block.lines === 2 && <Bone width={block.width * 0.4} height={12} />}
        </div>
      );
    case 'input':
      return <Bone className={s.input} height={38} />;
    case 'toggle':
      return (
        <div className={s.toggle}>
          <Bone width={block.width} height={12} />
          <Bone width={36} height={20} shape="pill" />
        </div>
      );
    case 'rows':
      return (
        <div className={clsx(s.rows, block.tree && s.tree)}>
          {block.widths.map((width, index) => (
            <div key={index} className={s.row}>
              <Bone width={16} height={16} />
              {block.tree && <Bone width={12} height={12} />}
              <Bone width={width} height={12} />
              <Bone className={s.badge} width={28} height={16} shape="pill" />
            </div>
          ))}
        </div>
      );
  }
}

interface Props {
  sections?: RailSection[];
  /** A rail laid out otherwise (Projects): the panel's header and body hold it. */
  children?: ReactNode;
  bodyClassName?: string;
}

/**
 * The filter rail while the page loads (LAB-3658): the real panel (its "Filters" header and the scrolling body) and
 * each real section as a card of the same height, with its title and a few rows. One sweep crosses the whole rail.
 */
export function FilterRailSkeleton({ sections, children, bodyClassName }: Props) {
  return (
    <div className={clsx(panel.root, s.root)} aria-hidden="true" data-skeleton="filter-rail">
      <div className={panel.header}>
        <Bone width={54} height={16} className={s.headerBone} />
        <Bone width={52} height={12} className={s.headerBone} />
      </div>
      <div className={clsx(panel.body, s.body, bodyClassName)}>
        {sections?.map((item, index) => (
          <div key={index} className={clsx(section.root, s.section)} style={{ height: item.height }}>
            {item.titleWidth !== undefined && (
              <div className={section.header}>
                <div className={s.title}>
                  <Bone width={item.titleWidth} height={14} />
                </div>
              </div>
            )}
            <div className={clsx(section.body, s.sectionBody)}>
              {item.blocks.map((block, blockIndex) => (
                <Block key={blockIndex} block={block} />
              ))}
            </div>
          </div>
        ))}
        {children}
      </div>
      <Sweep />
    </div>
  );
}

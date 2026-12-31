'use client';

import React, { useState } from 'react';
import clsx from 'clsx';

import { PillSwitch } from '@/components/ui/PillSwitch';

import { ISLANDS } from '../data/islands';
import type { PortfolioTile } from '../data/portfolio';
import { displayNameOf } from '../data/directoryUrl';
import { logoSrc } from '../data/logoSrc';
import { IslandsMap } from './IslandsMap';
import s from './PortfolioPanel.module.scss';

export type PortfolioView = 'map' | 'list';

const VIEWS: { value: PortfolioView; label: string }[] = [
  { value: 'map', label: 'Map' },
  { value: 'list', label: 'List' },
];

// Collapsed, the list shows a few rows and a fade; Show all opens the rest.
const COLLAPSED_HEIGHT_PX = 360;

type Props<T extends PortfolioTile> = {
  /** The merged teams as tiles, in fallback-file order (the map's MAP_STATES index them). A page may add fields its
   *  own handlers read (Explore's analytics send the team uid). */
  teams: T[];
  /** Load the map's logos when the visitor comes near it: for a page that has the map far below the fold. */
  lazyLogos?: boolean;
  onViewChanged?: (view: PortfolioView) => void;
  onTileOpened?: (logo: T) => void;
  onProfileClicked?: (logo: T, source: PortfolioView) => void;
  onShowAllToggled?: (expanded: boolean) => void;
};

/**
 * The portfolio: one black box (the islands' own sea) holding the Map / List
 * switch and whichever view is chosen, so switching doesn't jump between a
 * dark map and a light list.
 */
export const PortfolioPanel = <T extends PortfolioTile>({
  teams,
  lazyLogos,
  onViewChanged,
  onTileOpened,
  onProfileClicked,
  onShowAllToggled,
}: Props<T>) => {
  const [view, setView] = useState<PortfolioView>('map');

  return (
    <div className={s.islandsRoot}>
      <div className={s.panelHeader}>
        <PillSwitch
          kind="toggle"
          label="Portfolio view"
          options={VIEWS}
          value={view}
          onChange={(next) => {
            if (next === view) return;
            setView(next);
            onViewChanged?.(next);
          }}
          className={s.panelSwitch}
          optionClassName={s.panelTab}
          activeOptionClassName={s.panelTabOn}
          pillClassName={s.panelPill}
        />
      </div>
      {view === 'map' ? (
        <IslandsMap
          teams={teams}
          lazyLogos={lazyLogos}
          onTileOpened={onTileOpened}
          onProfileClicked={(logo) => onProfileClicked?.(logo, 'map')}
        />
      ) : (
        <PortfolioList
          teams={teams}
          onProfileClicked={(logo) => onProfileClicked?.(logo, 'list')}
          onShowAllToggled={onShowAllToggled}
        />
      )}
    </div>
  );
};

const PortfolioList = <T extends PortfolioTile>({
  teams,
  onProfileClicked,
  onShowAllToggled,
}: {
  teams: T[];
  onProfileClicked: (logo: T) => void;
  onShowAllToggled?: (expanded: boolean) => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const groups = ISLANDS.map((i) => ({ ...i, logos: teams.filter((l) => l.island === i.id) }));

  return (
    <div className={s.darkListWrap}>
      <div
        id="explore-portfolio-list"
        className={clsx(s.darkList, { [s.darkListCollapsed]: !expanded })}
        style={{ '--collapsed': `${COLLAPSED_HEIGHT_PX}px` } as React.CSSProperties}
      >
        {groups.map((g) => (
          <section key={g.id} aria-label={g.isCentre ? 'Protocol Labs' : g.name}>
            <h3 className={s.darkGroupTitle}>
              {g.isCentre ? 'Protocol Labs' : g.name} <span className={s.darkGroupCount}>{g.logos.length}</span>
            </h3>
            <ul className={s.darkGrid}>
              {g.logos.map((l) => (
                <li key={l.id}>
                  <a
                    className={s.darkItem}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onProfileClicked(l)}
                  >
                    <span className={s.darkLogo} style={{ background: g.color }}>
                      <img src={logoSrc(l.logo)} alt="" loading="lazy" />
                    </span>
                    <span className={s.darkName}>{displayNameOf(l)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <button
        type="button"
        className={s.darkMore}
        aria-expanded={expanded}
        aria-controls="explore-portfolio-list"
        onClick={() => {
          setExpanded((e) => !e);
          onShowAllToggled?.(!expanded);
        }}
      >
        {expanded ? 'Show less' : `Show all ${teams.length} teams`}
      </button>
    </div>
  );
};

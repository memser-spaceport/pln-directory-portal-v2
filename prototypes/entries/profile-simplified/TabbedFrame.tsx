'use client';

import { useRef, type ReactNode } from 'react';
import clsx from 'clsx';

import { Tabs } from '@/components/common/Tabs';
import { TagsList } from '@/components/common/profile/TagsList';
import { Tooltip } from '@/components/core/tooltip/tooltip';
import { getProfileFromURL, getSocialLinkUrl } from '@/utils/common.utils';
import { getContactLogoByProvider } from '@/utils/profile/getContactLogoByProvider';
import tn from '@/components/page/home/TeamNews/TeamNews.module.scss';
import card from '@/components/page/home/TeamNews/components/NewsCard/NewsCard.module.scss';

import c from './CenteredLayout.module.scss';
import s from './TabbedTeam.module.scss';

/**
 * What the team and member profiles share in "Version: Tabs", so the two read
 * as one kind of page: the compact header closed by its tabs (which stay at the top
 * of the screen while the page scrolls, standup 2026-12-28), the three-card
 * "latest" strip on Overview, the filter pills inside a tab, and the links at
 * the top of the right column's Details card.
 */

export const Dot = () => (
  <span className={c.dot} aria-hidden="true">
    ·
  </span>
);

export function TabbedHeader<T extends string>({
  picture,
  person = false,
  name,
  facts,
  corner,
  tagline,
  tags,
  links,
  tab,
  onTab,
  counted,
}: {
  picture: string;
  /** People get a round picture, teams a rounded square. */
  person?: boolean;
  name: string;
  facts: ReactNode;
  corner: ReactNode;
  tagline?: string;
  tags: { title: string }[];
  /** Contact links, when the page has no right column to hold them. */
  links?: ReactNode;
  tab: T;
  onTab: (tab: T) => void;
  /** The tabs after Overview. The caller leaves out any with nothing in them. */
  counted: { value: T; label: string; count: number }[];
}) {
  const headerRef = useRef<HTMLElement>(null);
  /* Pressed while stuck, a tab opens at its own top, not where the last one was left. */
  const pick = (next: T) => {
    onTab(next);
    const above = headerRef.current?.getBoundingClientRect().bottom ?? 0;
    if (above < 0) (document.body.scrollTop > 0 ? document.body : window).scrollBy(0, above);
  };
  const hasTabs = counted.length > 0;

  return (
    <>
      <header ref={headerRef} className={clsx(c.hero, s.header, hasTabs && s.headerOverTabs)}>
        <div className={s.identity}>
          <img className={clsx(s.logo, person && s.photo)} src={picture} alt="" width={72} height={72} />
          <div className={s.who}>
            <h1 className={s.name}>{name}</h1>
            <div className={clsx(c.facts, s.facts)}>{facts}</div>
          </div>
          {corner}
        </div>
        {tagline && <p className={s.tagline}>{tagline}</p>}
        <TagsList tags={tags} tagsToShow={6} classes={{ tag: c.tag }} />
        {links}
      </header>
      {hasTabs && (
        <div className={s.tabBar}>
          <Tabs
            value={tab}
            onValueChange={(v) => pick(v as T)}
            ariaLabel={`${name} profile`}
            tabs={[
              { value: 'overview', label: 'Overview' },
              ...counted.map((t) => ({ value: t.value, label: t.label, badge: t.count })),
            ]}
            classes={{ root: s.tabs, tab: s.tab, badge: s.tabCount }}
          />
        </div>
      )}
    </>
  );
}

/* ---- Overview: the newest thing of each kind ---- */

export interface LatestItem {
  key: string;
  kind: string;
  /** The news feed's colour for this kind of story. */
  dotClass?: string;
  title: string;
  time: string;
  /** One or the other: open in place, or go to the thing's own page. */
  onOpen?: () => void;
  href?: string;
}

export function LatestCards({ items }: { items: LatestItem[] }) {
  return (
    <ul className={s.latest}>
      {items.map((item) => {
        const body = (
          <>
            <span className={card.eventType}>
              {item.dotClass && <span className={clsx(card.eventDot, item.dotClass)} aria-hidden="true" />}
              <span className={s.latestKind}>{item.kind}</span>
            </span>
            <span className={s.latestTitle}>{item.title}</span>
            <span className={s.latestTime}>{item.time}</span>
          </>
        );
        return (
          <li key={item.key}>
            {item.href ? (
              <a className={s.latestCard} href={item.href} target="_blank" rel="noreferrer">
                {body}
              </a>
            ) : (
              <button type="button" className={s.latestCard} onClick={item.onOpen}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ---- Inside a tab: the home feed's pills, with counts ---- */

export function KindPills<K extends string>({
  label,
  kinds,
  value,
  onChange,
}: {
  label: string;
  kinds: { id: K; label: string; count: number }[];
  value: K;
  onChange: (kind: K) => void;
}) {
  return (
    <div className={s.kinds} role="group" aria-label={label}>
      {kinds.map((k) => (
        <button
          key={k.id}
          type="button"
          aria-pressed={k.id === value}
          className={clsx(tn.cat, s.kind, k.id === value && tn.catActive)}
          onClick={() => onChange(k.id)}
        >
          {k.label} {k.count}
        </button>
      ))}
    </div>
  );
}

/* ---- Right column: links ---- */

export interface ProfileLink {
  /** The provider, as production's contact logos name it. */
  type: string;
  /** What the profile stores: a handle, an address or a URL. */
  value?: string | null;
  /** Written out as its own row: something a reader reads or copies. The rest are icons. */
  text?: string;
}

const PROVIDER: Record<string, string> = {
  linkedin: 'LinkedIn',
  twitter: 'X',
  github: 'GitHub',
};
const providerName = (type: string) => PROVIDER[type] ?? type.charAt(0).toUpperCase() + type.slice(1);

/**
 * Contact Details without its own section. Addresses are written out, socials
 * are one row of production's logos with the handle in a tooltip, and a link
 * that isn't filled in is not drawn.
 */
export function ProfileLinks({ links, kind }: { links: ProfileLink[]; kind: 'member' | 'company' }) {
  const filled = links
    .filter((l): l is ProfileLink & { value: string } => Boolean(l.value))
    .map((l) => {
      const handle = getProfileFromURL(l.value, l.type) || l.value;
      // A team's contact method can be a page instead of an address, and the
      // helper would put `mailto:` in front of it.
      const isPage = l.type === 'email' && /^https?:/.test(l.value);
      return { ...l, handle, href: isPage ? l.value : getSocialLinkUrl(handle, l.type, l.value, kind) };
    });
  const rows = filled.filter((l) => l.text);
  const icons = filled.filter((l) => !l.text);

  return (
    <div className={s.links}>
      {rows.map((l) => (
        <a key={l.type} className={s.linkRow} href={l.href} target="_blank" rel="noreferrer">
          <img src={getContactLogoByProvider(l.type)} alt={providerName(l.type)} width={20} height={20} />
          <span className={s.linkText}>{l.text}</span>
        </a>
      ))}
      {icons.length > 0 && (
        <ul className={s.linkIcons}>
          {icons.map((l) => (
            <li key={l.type}>
              <Tooltip
                asChild
                trigger={
                  <a
                    className={s.linkIcon}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${providerName(l.type)}: ${l.handle}`}
                  >
                    <img src={getContactLogoByProvider(l.type)} alt="" width={24} height={24} />
                  </a>
                }
                content={l.type === 'blog' ? 'Blog' : `${providerName(l.type)}: ${l.handle}`}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

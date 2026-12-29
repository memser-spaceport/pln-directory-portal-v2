import React from 'react';
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import Loading from '@/app/events/contributors/loading';
import { ContributorsPage } from '@/components/page/events/contributors/ContributorsPage';
import { CONTRIBUTOR_PEOPLE, CONTRIBUTOR_TEAMS, CONTRIBUTORS_NOW } from '@/services/events/contributors.fixtures';

/* LAB-3668: `/events/contributors` loads in the page's own frame. The rail sits on the left, the content column is
   centred, and every block lands where the page puts it. Before, it was a bare column pinned left, so the page jumped
   when it landed. jsdom applies no CSS, so these check that the skeleton has the page's boxes in the same places (the
   frame, then each block in order, under class names that match the page's); skeleton-styles.test.ts pins the copied
   rules to the page's, and the positions were measured in the browser. */

jest.mock('@/analytics/events.analytics', () => ({
  useEventsAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));

const mockSearch = { value: '' };
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/events/contributors',
  useSearchParams: () => new URLSearchParams(mockSearch.value),
}));

beforeEach(() => {
  mockSearch.value = '';
});

const skeleton = () => render(<Loading />).container;
const realPage = () =>
  render(<ContributorsPage people={CONTRIBUTOR_PEOPLE} teams={CONTRIBUTOR_TEAMS} now={CONTRIBUTORS_NOW} />).container;

/** The element's place in the frame: each box from the layout's section down to it, by tag and classes. */
const chain = (el: Element | null) => {
  const path: string[] = [];
  for (let node = el; node && node.tagName !== 'SECTION'; node = node.parentElement) {
    path.unshift(`${node.tagName.toLowerCase()}.${Array.from(node.classList).sort().join('.')}`);
  }
  return path;
};

// The content column's blocks, by the page's own classes, in order.
const BLOCKS = ['back', 'header', 'tabs', 'mobileFilters', 'resultLine', 'grid'];
const blocks = (root: ParentNode) =>
  Array.from(root.querySelector('section > main > .content')?.children ?? []).map(
    (child) => BLOCKS.find((name) => child.classList.contains(name)) ?? child.tagName,
  );

const tiles = (root: ParentNode) => Array.from(root.querySelectorAll('[data-skeleton-tile="contributor"]'));

describe('Event contributors loading state (LAB-3668)', () => {
  it('is the page’s frame: the rail column on the left and the content column, as the page has them', () => {
    const loading = skeleton();
    const page = realPage();

    expect(loading.querySelector('section > aside > .railWrap')).toBeInTheDocument();
    expect(chain(loading.querySelector('section > aside > .railWrap'))).toEqual(
      chain(page.querySelector('section > aside > .railWrap')),
    );
    expect(chain(loading.querySelector('main > .content'))).toEqual(chain(page.querySelector('main > .content')));
    expect(loading.firstElementChild).toHaveClass('shell');
  });

  it('puts each block where the page does: Back, the heading, the switch, the phone bar, the result line, the cards', () => {
    const loading = skeleton();
    expect(blocks(loading)).toEqual(['back', 'header', 'tabs', 'mobileFilters', 'resultLine', 'grid']);
    // The page has the applied-filter chips between the bar and the result line only once a filter is set.
    expect(blocks(loading)).toEqual(blocks(realPage()));

    for (const selector of ['main .mobileFilters', 'main ul.grid']) {
      expect(chain(loading.querySelector(selector))).toEqual(chain(realPage().querySelector(selector)));
    }
  });

  it('shows the heading’s text in the heading’s boxes, so it wraps as the page’s does, but no second h1 or lede', () => {
    const loading = skeleton();
    const page = realPage();
    // The fallback stays in the server HTML next to the page, so it must not add a heading or a paragraph.
    expect(loading.querySelector('h1, header, p')).toBeNull();

    const header = loading.querySelector('main > .content > .header') as HTMLElement;
    expect(Array.from(header.children).map((child) => [child.tagName, child.className])).toEqual([
      ['DIV', 'title'],
      ['DIV', 'lede'],
    ]);
    expect(header.children[0].textContent).toBe(page.querySelector('main h1')?.textContent);
    expect(header.children[0].textContent).toBe('Event contributors');
    expect(header.children[1].textContent).toBe(page.querySelector('main header > p')?.textContent);
    expect(page.querySelector('main h1')).toHaveClass('title');
    expect(page.querySelector('main header > p')).toHaveClass('lede');
  });

  it('holds the switch’s box, with room for both counts, and the phone filter bar’s own box', () => {
    const loading = skeleton();
    const page = realPage();

    const holder = loading.querySelector('[data-skeleton="contributors-switch"]') as HTMLElement;
    const pill = page.querySelector('[role="group"][aria-label="Contributors"]') as HTMLElement;
    expect(holder).toHaveClass('tabs');
    expect(pill).toHaveClass('viewSwitch', 'tabs');
    expect(Array.from(holder.children).map((bone) => (bone as HTMLElement).style.height)).toEqual(['24px', '24px']);

    const bar = loading.querySelector('.mobileFilters > [data-skeleton="mobile-filter-bar"]') as HTMLElement;
    expect(bar).toHaveClass('root');
    expect(page.querySelector('.mobileFilters > .root')).toBeInTheDocument();
    // Filters, then "Show:" and the tab's menu.
    expect(Array.from(bar.querySelectorAll<HTMLElement>('.bone')).map((bone) => bone.style.width)).toEqual([
      '74px',
      '40px',
      '79px',
    ]);
  });

  it('holds the rail: the search, then Contributed as and Region at their real heights', () => {
    const rail = skeleton().querySelector('aside [data-skeleton="filter-rail"]') as HTMLElement;
    expect(rail).toBeInTheDocument();
    const sections = Array.from(rail.querySelectorAll<HTMLElement>('.body > .root[style]'));
    expect(sections.map((section) => section.style.height)).toEqual(['64px', '179px', '211px']);
    // The search heads the rail in a section with no title, as on the page.
    expect(sections[0].querySelector('.header')).toBeNull();
    expect(sections[1].querySelector('.header')).toBeInTheDocument();
    expect(sections[2].querySelector('.header')).toBeInTheDocument();
  });

  it('shows people cards on People: a photo, name, role and city, how they contributed, the foot', () => {
    const loading = skeleton();
    const all = tiles(loading);
    expect(all).toHaveLength(12);
    for (const tile of all) {
      expect(tile).toHaveClass('card');
      expect(tile.parentElement?.tagName).toBe('LI');
      expect(tile.parentElement?.parentElement).toHaveClass('grid');
    }
    const [first] = all;
    expect(first.querySelector('.top > .bone')).toHaveClass('round');
    // Name and "Role · Team", then the city line.
    expect(first.querySelectorAll('.who > .line')).toHaveLength(2);
    expect(Array.from(first.children).map((child) => child.className)).toEqual([
      'top',
      'line',
      'line roles',
      'foot',
      expect.stringContaining('sweep'),
    ]);
  });

  it('shows team cards on ?tab=teams: a square logo and the name, no role or city', () => {
    mockSearch.value = 'tab=teams';
    const [first] = tiles(skeleton());
    expect(first.querySelector('.top > .bone')).not.toHaveClass('round');
    expect(first.querySelectorAll('.who > .line')).toHaveLength(1);
    expect(Array.from(first.children).map((child) => child.className)).toEqual([
      'top',
      'line roles',
      'foot',
      expect.stringContaining('sweep'),
    ]);
  });

  it('shimmers only with the shared sweep (still under reduced motion): one per card, one per bone outside a card', () => {
    const loading = skeleton();
    expect(loading.querySelector('.react-loading-skeleton')).toBeNull();
    for (const tile of tiles(loading)) {
      expect(tile.querySelectorAll('[data-skeleton-sweep]')).toHaveLength(1);
      expect(tile.lastElementChild).toHaveAttribute('data-skeleton-sweep');
    }
    const outside = Array.from(loading.querySelectorAll('main .bone')).filter(
      (bone) => !bone.closest('[data-skeleton-tile]'),
    );
    expect(outside.length).toBeGreaterThan(0);
    for (const bone of outside) expect(bone.querySelector('[data-skeleton-sweep]')).toBeInTheDocument();
    expect(loading.querySelectorAll('aside [data-skeleton-sweep]')).toHaveLength(1);
  });

  it('keeps the page busy for assistive tech and hides the bones', () => {
    const loading = skeleton();
    expect(loading.querySelector('main > .content')).toHaveAttribute('aria-busy', 'true');
    for (const selector of [
      '[data-skeleton="contributors-switch"]',
      '.content > .resultLine',
      'ul.grid',
      '[data-skeleton="filter-rail"]',
    ]) {
      expect(loading.querySelector(selector)).toHaveAttribute('aria-hidden', 'true');
    }
  });
});

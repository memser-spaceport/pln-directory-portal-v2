/**
 * @jest-environment node
 */
/** LAB-3820: styles jsdom never applies. */
import path from 'path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import * as sass from 'sass';

import { AppliedFilterChips } from '@/components/common/filters/AppliedFilterChips';

const root = path.resolve(__dirname, '../../..');
const css = (name: string) =>
  sass.compile(path.join(root, `components/common/filters/${name}/${name}.module.scss`), { loadPaths: [root] }).css;

/** The body of a top-level `@media` block that holds this selector. */
const inMedia = (source: string, media: string, selector: string) =>
  source
    .split('@media ')
    .slice(1)
    .filter((block) => block.startsWith(media))
    .map((block) => block.split(`  ${selector} {`)[1]?.split('}')[0])
    .find(Boolean)
    ?.trim();

describe('applied filters styles', () => {
  it('takes "Clear all" out of the row from 1024px, where the filter rail has its own', () => {
    expect(inMedia(css('AppliedFilterChips'), '(min-width: 1024px)', '.clear')).toBe('display: none;');
  });

  it('cuts the row off in the server HTML, where the fit is not known, rather than squeeze the chips', () => {
    const chips = ['AI', 'DeFi'].map((label) => ({ id: label, label, onRemove: () => {} }));
    const html = renderToString(createElement(AppliedFilterChips, { chips, onClearAll: () => {}, isFolding: true }));
    expect(html).toMatch(/class="chips folding unmeasured"/);
    expect(css('AppliedFilterChips')).toMatch(/\.unmeasured \.chip \{\s+flex-shrink: 0;/);
  });

  it('moves nothing under reduced motion', () => {
    const REDUCED = '(prefers-reduced-motion: reduce)';
    const chips = css('AppliedFilterChips');
    const bar = css('AppliedFiltersBar');
    // The base rules animate, so the ones below have something to stop.
    expect(chips).toMatch(/\.chip \{[^}]*transition:\s+transform 150ms ease-out/);
    expect(inMedia(chips, REDUCED, '.chip')).toMatch(/transition: none/);
    expect(inMedia(chips, REDUCED, '.chip:active')).toBe('transform: none;');
    expect(inMedia(chips, REDUCED, '.unfolded')).toMatch(/animation: none/);
    for (const selector of ['.moving::after', '.quiet.moving .inner', '.quiet.stuck.moving .inner']) {
      expect(inMedia(bar, REDUCED, selector)).toMatch(/transition: none/);
    }
  });
});

/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3713: the calendar modal's rules that jsdom does not apply, read from the compiled SCSS: a long name wraps in
 * its pill, a failed lookup's "Try again" sticks to the bottom of the list, and a phone keeps its room for the keyboard.
 */

const root = process.cwd();
const css = (rel: string) => sass.compile(path.join(root, rel), { loadPaths: [root] }).css;
const modal = css('components/page/events/calendars/CalendarModal/CalendarModal.module.scss');
const search = css('components/page/events/calendars/CalendarFacetSearch/CalendarFacetSearch.module.scss');

/** The declarations of the rules whose whole selector is `selector`, outside any media query, one per line. */
const rule = (sheet: string, selector: string) =>
  Array.from(sheet.matchAll(new RegExp(`(?:^|\\n)${selector.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`, 'g')), (m) =>
    m[1].replace(/\s+/g, ' ').trim(),
  ).join(' ');
/** What is inside the phone media query (max-width: 639px). */
const phone = (sheet: string) =>
  Array.from(sheet.matchAll(/@media \(max-width: \d+px\) \{([\s\S]*?)\n\}/g), (m) => m[1].replace(/\s+/g, ' ')).join(
    ' ',
  );

describe('a pill', () => {
  const pill = rule(modal, '.pill');

  it('grows to hold a long name, wrapped anywhere, and never past its row', () => {
    expect(pill).toContain('min-height: 28px;');
    expect(pill).toContain('max-width: 100%;');
    expect(pill).toContain('padding: 3px 10px;');
    expect(pill).toContain('border-radius: 14px;');
    expect(pill).toContain('text-align: left;');
    expect(pill).toContain('overflow-wrap: anywhere;');
  });

  it('is no longer fixed at 28px or fully round', () => {
    expect(pill).not.toMatch(/(?<!min-)height: 28px/);
    expect(pill).not.toContain('999px');
    expect(pill).not.toContain('padding: 0 10px');
  });

  it("keeps a focus pill's dot at 8px", () => {
    expect(rule(modal, '.dot')).toMatch(/width: 8px; height: 8px;.*flex-shrink: 0;/);
  });
});

describe('the dropdown of a failed lookup', () => {
  it('sticks its status block to the bottom, and the list scrolls clear of it', () => {
    const block = rule(search, '.statusFailed');
    expect(block).toContain('position: sticky;');
    expect(block).toContain('bottom: -4px;');
    expect(block).toContain('margin: 0 -4px -4px;');
    expect(block).toContain('padding: 8px 14px 12px;');
    expect(block).toContain('background: var(--background-base-white, #ffffff);');
    expect(block).toContain('border-top: 1px solid var(--border-neutral-subtle, rgba(27, 56, 96, 0.12));');
    expect(rule(search, '.listFailed')).toContain('scroll-padding-bottom: 61px;');
  });

  it('leaves the ordinary status line where it is', () => {
    expect(rule(search, '.status')).not.toContain('sticky');
  });
});

describe('room for the phone keyboard', () => {
  it('is 264px from the first search focus (.searched) with nothing taking it back', () => {
    const rules = phone(modal);
    expect(rules).toMatch(/\.content\.content\.searched \{ padding-bottom: 264px; \}/);
    expect(rules).not.toContain(':has(');
    expect(rules).not.toContain('transition');
    expect(modal).not.toContain('placeholder-shown');
  });
});

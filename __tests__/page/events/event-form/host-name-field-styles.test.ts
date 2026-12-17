/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3655: the host suggestion list's CSS, read from the compiled rules (jsdom applies no stylesheet): the list's
 * entrance and its reduced-motion twin, the mouse-only hover, the row heights and the picture shapes.
 */

const root = process.cwd();
const sheet = sass.compile(path.join(root, 'components/page/events/event-form/HostNameField.module.scss'), {
  loadPaths: [root],
}).css;

/** The bodies of the rules whose whole selector is `selector`, outside any media query. */
const rules = (selector: string) =>
  Array.from(sheet.matchAll(new RegExp(`(?:^|\\n)\\${selector} \\{([^}]*)\\}`, 'g')), (m) => m[1]).join('\n');
/** The bodies of the media queries `query`, with their rules. */
const media = (query: string) =>
  Array.from(sheet.matchAll(new RegExp(`@media ${query.replace(/[()]/g, '\\$&')} \\{([\\s\\S]*?)\\n\\}`, 'g')), (m) =>
    m[1].replace(/\s+/g, ' '),
  ).join('\n');

describe('the host suggestion list', () => {
  it('drops in 4px with a fade over 150ms on an ease-out curve', () => {
    expect(rules('.list')).toMatch(/animation: \S+ 150ms cubic-bezier\(0\.215, 0\.61, 0\.355, 1\);/);
    const name = rules('.list').match(/animation: (\S+) /)?.[1];
    expect(sheet).toMatch(
      new RegExp(`@keyframes ${name} \\{\\s*from \\{\\s*opacity: 0;\\s*transform: translateY\\(-4px\\);\\s*\\}`),
    );
  });

  it('does not move under reduced motion', () => {
    expect(media('(prefers-reduced-motion: reduce)')).toContain('.list { animation: none; }');
  });

  it('highlights a row on hover only for a mouse', () => {
    expect(media('(hover: hover) and (pointer: fine)')).toMatch(
      /\.option:hover \{ background: [^;]+; color: [^;]+; \}/,
    );
    expect(rules('.option:hover')).toBe('');
  });

  it('keeps a row at least 40px tall, and 44px on a phone', () => {
    expect(rules('.option')).toContain('min-height: 40px;');
    expect(media('(max-width: 639px)')).toContain('.option { min-height: 44px; }');
  });

  it('draws a 24px picture: square with 4px corners for a team, round for a member', () => {
    expect(rules('.picture')).toMatch(/width: 24px;\s*height: 24px;/);
    expect(rules('.picture')).toContain('border-radius: 4px;');
    expect(rules('.pictureMember')).toContain('border-radius: 50%;');
  });
});

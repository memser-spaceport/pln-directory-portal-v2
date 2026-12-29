/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3655: the host suggestion list's CSS, read from the compiled rules (jsdom applies no stylesheet): the list's
 * entrance and its reduced-motion twin, no hover rule of its own, the row heights, the picture shapes and place.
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
  it('keeps the picture beside the name when a row wraps: pinned to the top, 6px down', () => {
    const picture = rules('.picture');
    expect(picture).toContain('align-self: flex-start;');
    expect(picture).toContain('margin-top: 6px;');
    // The row still centres; the picture alone opts out.
    expect(rules('.option')).toContain('align-items: center;');
  });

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

  it('has no hover colour of its own: the pointer moves the one highlight (.optionActive)', () => {
    expect(sheet).not.toContain(':hover');
  });

  it('keeps a row at least 40px tall, and 44px on a phone', () => {
    expect(rules('.option')).toContain('min-height: 40px;');
    expect(media('(max-width: 639px)')).toContain('.option { min-height: 44px; }');
  });

  it('dims a linked row’s in-field picture to 0.6 with its disabled input while the form saves', () => {
    const busy = sheet.match(/\n\.field:has\(input:disabled\) \.linkedPicture \{([^}]*)\}/)?.[1] ?? '';
    expect(busy).toContain('opacity: 0.6;');
    // At rest the picture is not dimmed.
    expect(rules('.linkedPicture')).not.toContain('opacity');
  });

  it('draws a 24px picture: square with 4px corners for a team, round for a member', () => {
    expect(rules('.picture')).toMatch(/width: 24px;\s*height: 24px;/);
    expect(rules('.picture')).toContain('border-radius: 4px;');
    expect(rules('.pictureMember')).toContain('border-radius: 50%;');
  });
});

describe('a linked host row (LAB-3655 step 2)', () => {
  const section = sass.compile(path.join(root, 'components/page/events/event-form/HostSection.module.scss'), {
    loadPaths: [root],
  }).css;
  const sectionRules = (selector: string) =>
    Array.from(
      section.matchAll(new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')} \\{([^}]*)\\}`, 'g')),
      (m) => m[1],
    ).join('\n');

  it('draws the picture in the field at 20px, square with 4px corners (a member gets .pictureMember)', () => {
    expect(rules('.linkedPicture')).toMatch(/width: 20px;\s*height: 20px;/);
    expect(rules('.linkedPicture')).toContain('border-radius: 4px;');
    // .pictureMember comes later, so it rounds a member's picture in the field too.
    expect(sheet.indexOf('.pictureMember {')).toBeGreaterThan(sheet.indexOf('.linkedPicture {'));
  });

  it('places a co-host picture 12px inside the border, centred, and moves the text past it', () => {
    expect(sectionRules('.picture')).toContain('position: absolute;');
    expect(sectionRules('.picture')).toContain('left: 13px;');
    expect(sectionRules('.picture')).toContain('top: 50%;');
    expect(sectionRules('.picture')).toContain('transform: translateY(-50%);');
    expect(sectionRules('.picture')).toContain('pointer-events: none;');
    // `input.` outranks the form's `.input` padding.
    expect(sectionRules('input.inputLinked')).toContain('padding-left: 44px;');
  });

  it('hides the "Linked to" description from sight only', () => {
    expect(rules('.srOnly')).toContain('position: absolute;');
    expect(rules('.srOnly')).toContain('clip: rect(0 0 0 0);');
  });
});

/**
 * @jest-environment node
 */
/**
 * LAB-3658: the page skeletons' CSS, which jsdom never applies. One shimmer (one class, one keyframes, one timing) for
 * every page, transform only, and still under reduced motion; tiles the size of each page's real card.
 */
import fs from 'fs';
import path from 'path';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');
const KIT = 'components/common/skeleton/Skeleton.module.scss';
const PAGES = {
  members: 'components/page/members/MembersSkeleton/MembersSkeleton.module.scss',
  teams: 'components/page/teams/TeamsSkeleton/TeamsSkeleton.module.scss',
  projects: 'components/page/projects/ProjectsSkeleton/ProjectsSkeleton.module.scss',
  rail: 'components/common/skeleton/FilterRailSkeleton.module.scss',
  contributors: 'components/page/events/contributors/ContributorsSkeleton.module.scss',
};
const WIDE = '@media (min-width: 1024px)';
const TABLET = '@media (min-width: 768px)';
const REDUCED = '@media (prefers-reduced-motion: reduce)';

const css = (file: string) => sass.compile(path.join(root, file), { loadPaths: [root], style: 'expanded' }).css;

type Rule = { selector: string; media: string; decls: Record<string, string> };

function rules(file: string): Rule[] {
  const out: Rule[] = [];
  const stack: string[] = [];
  let buffer = '';
  for (const char of css(file)) {
    if (char === '{') {
      stack.push(buffer.trim());
      buffer = '';
    } else if (char === '}') {
      const head = stack.pop() ?? '';
      if (!head.startsWith('@')) {
        const decls: Record<string, string> = {};
        for (const item of buffer.split(';')) {
          const at = item.indexOf(':');
          if (at > 0) decls[item.slice(0, at).trim()] = item.slice(at + 1).trim();
        }
        out.push({ selector: head, media: stack.filter((s) => s.startsWith('@')).join(' '), decls });
      }
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return out;
}

const decl = (file: string, selector: string, property: string, media = '') =>
  rules(file)
    .filter((r) => r.selector === selector && r.media === media && property in r.decls)
    .at(-1)?.decls[property];

describe('page skeleton styles (LAB-3658)', () => {
  it('sweeps with one shared animation: transform only, 1.6s, linear, for ever', () => {
    expect(decl(KIT, '.sweep::after', 'animation')).toBe('skeletonSweep 1600ms linear infinite');
    expect(decl(KIT, '.sweep::after', 'transform')).toBe('translateX(-100%)');
    const frames = rules(KIT).filter((r) => r.media === '@keyframes skeletonSweep');
    expect(frames.map((r) => r.selector)).toEqual(['0%', '70%, 100%']);
    expect(frames.flatMap((r) => Object.keys(r.decls))).toEqual(['transform', 'transform']);
  });

  it('no page skeleton has a shimmer or an animation of its own', () => {
    for (const file of Object.values(PAGES)) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      expect(source).not.toMatch(/@keyframes|animation|transition/);
    }
  });

  it('stays still under reduced motion: no sweep at all', () => {
    expect(decl(KIT, '.sweep', 'display', REDUCED)).toBe('none');
    expect(decl(KIT, '.sweep::after', 'animation', REDUCED)).toBe('none');
  });

  it('sizes each tile like its page’s card', () => {
    expect(decl(PAGES.members, '.gridTile', 'height')).toBe('162px');
    expect(decl(PAGES.members, '.gridTile', 'height', WIDE)).toBe('206px');
    expect(decl(PAGES.members, '.gridTile.signedIn', 'height', WIDE)).toBe('230px');
    expect(decl(PAGES.members, '.listTile', 'height')).toBe('142px');
    expect(decl(PAGES.members, '.listTile', 'height', WIDE)).toBe('112px');

    expect(decl(PAGES.teams, '.tile', 'height')).toBe('168px');
    expect(decl(PAGES.teams, '.tile', 'height', WIDE)).toBe('261px');

    expect([decl(PAGES.projects, '.gridTile', 'width'), decl(PAGES.projects, '.gridTile', 'height')]).toEqual([
      '167.5px',
      '173px',
    ]);
    expect([
      decl(PAGES.projects, '.gridTile', 'width', WIDE),
      decl(PAGES.projects, '.gridTile', 'height', WIDE),
    ]).toEqual(['289px', '285px']);
    expect(decl(PAGES.projects, '.listTile', 'height')).toBe('158px');
    expect(decl(PAGES.projects, '.listTile', 'height', TABLET)).toBe('112px');
  });

  it('shares the Projects grid and list with the cards (one module, not a copy)', () => {
    const wrapper = fs.readFileSync(path.join(root, 'components/page/projects/projectlist-wrapper.tsx'), 'utf8');
    const skeleton = fs.readFileSync(
      path.join(root, 'components/page/projects/ProjectsSkeleton/ProjectsSkeleton.tsx'),
      'utf8',
    );
    expect(wrapper).toMatch(/from '\.\/ProjectsList\.module\.scss'/);
    expect(skeleton).toMatch(/from '\.\.\/ProjectsList\.module\.scss'/);
    expect(wrapper).not.toMatch(/\.project-list__grid \{|\.project-list__list \{/);
  });

  // Review of LAB-3658: moving the list out of styled-jsx had dropped the rows' 16px inset below 1024px.
  it('insets the Projects List rows 16px below 1024px, and not from 1024', () => {
    const LIST_MODULE = 'components/page/projects/ProjectsList.module.scss';
    expect(decl(LIST_MODULE, '.listItem', 'width')).toBe('100%');
    expect(decl(LIST_MODULE, '.listItem', 'padding')).toBe('0 16px');
    expect(decl(LIST_MODULE, '.listItem', 'padding', WIDE)).toBe('0');
  });
});

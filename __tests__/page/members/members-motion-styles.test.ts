/**
 * @jest-environment node
 */
/**
 * LAB-3650: the members page motion lives in CSS, which jsdom never applies (the SCSS modules are class-name stand-ins
 * in Jest). These compile the stylesheets and read the rules: the timings from the ticket, no `transition: all`, and a
 * `prefers-reduced-motion` switch-off for every rule that animates.
 */
import fs from 'fs';
import path from 'path';
import * as sass from 'sass';

const root = path.resolve(__dirname, '../../..');

const FILES = {
  loader: 'components/page/members/MembersContentLoader/MembersContentLoader.module.scss',
  list: 'components/page/members/MemberInfiniteList/MemberInfiniteList.module.scss',
  card: 'components/page/members/MemberCard/MemberCard.module.scss',
  sort: 'components/common/filters/SortDropdown/SortDropdown.module.scss',
  sheet: 'components/common/filters/MobileFilterWrapper/MobileFilterWrapper.module.scss',
  controls: 'components/common/filters/MobileFilterControls/MobileFilterControls.module.scss',
  search: 'components/common/filters/FilterSearchInput/FilterSearchInput.module.scss',
  range: 'components/common/filters/GenericRangeInput/GenericRangeInput.module.scss',
  slider: 'components/page/members/MembersFilter/FilterRange/FilterRange.module.scss',
  checkSize: 'components/page/members/MembersFilter/FilterCheckSizeInput/FilterCheckSizeInput.module.scss',
  formSwitch: 'components/form/FormSwitch/FormSwitch.module.scss',
  pills: 'components/page/DirectoryCollections/components/QuickFilterPills/QuickFilterPills.module.scss',
  button: 'components/common/Button/Button.module.scss',
};

type Rule = { selector: string; media: string; decls: Record<string, string> };

/** The flat list of style rules of a compiled sheet, each with the `@media` it sits in ('' for none). */
function rules(file: string): Rule[] {
  const css = sass.compile(path.join(root, file), { loadPaths: [root], style: 'expanded' }).css;
  const out: Rule[] = [];
  const stack: string[] = [];
  let buffer = '';
  for (const char of css) {
    if (char === '{') {
      stack.push(buffer.trim());
      buffer = '';
    } else if (char === '}') {
      const head = stack.pop() ?? '';
      if (!head.startsWith('@') && !/^(from|to|\d+%)$/.test(head) && !stack.some((s) => s.startsWith('@keyframes'))) {
        const decls: Record<string, string> = {};
        for (const decl of buffer.split(';')) {
          const at = decl.indexOf(':');
          if (at > 0)
            decls[decl.slice(0, at).trim()] = decl
              .slice(at + 1)
              .trim()
              .replace(/\s+/g, ' ');
        }
        out.push({ selector: head, media: stack.filter((s) => s.startsWith('@media')).join(' '), decls });
      }
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return out;
}

function decl(file: string, selector: string, property: string, media = ''): string | undefined {
  const matches = rules(file).filter((r) => r.selector === selector && r.media === media && property in r.decls);
  return matches.at(-1)?.decls[property];
}

const REDUCE = '@media (prefers-reduced-motion: reduce)';
const QUINT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const MOUSE = '@media (hover: hover) and (pointer: fine)';

describe('members page motion styles (LAB-3650)', () => {
  it.each(Object.entries(FILES))('%s: names its transitions, never `all`', (_, file) => {
    for (const rule of rules(file)) {
      expect(rule.decls.transition ?? '').not.toMatch(/\ball\b/);
    }
  });

  it.each(Object.entries(FILES))('%s: switches off every transition and animation under reduced motion', (_, file) => {
    const all = rules(file);
    const animated = all.filter(
      (r) =>
        r.media !== REDUCE &&
        ((r.decls.transition && r.decls.transition !== 'none') || (r.decls.animation && r.decls.animation !== 'none')),
    );
    for (const rule of animated) {
      const off = all.find(
        (r) => r.media === REDUCE && r.selector.split(',').some((part) => part.trim() === rule.selector),
      );
      const kind = rule.decls.transition && rule.decls.transition !== 'none' ? 'transition' : 'animation';
      expect([rule.selector, off?.decls[kind]]).toEqual([rule.selector, 'none']);
    }
  });

  it('dims the old results to 0.5 after a 100 ms wait and un-dims them over 150 ms', () => {
    expect(decl(FILES.loader, '.results', 'transition')).toBe('opacity 150ms ease-out');
    expect(decl(FILES.loader, '.dimmed', 'opacity')).toBe('0.5');
    expect(decl(FILES.loader, '.dimmed', 'transition')).toBe('opacity 150ms ease-out 100ms');
  });

  it('fades the skeleton in over the dimmed results, 150 ms on the strong ease-out', () => {
    expect(decl(FILES.loader, '.skeleton', 'animation')).toBe(`resultsFadeIn 150ms ${QUINT}`);
  });

  it('fades the skeleton out over the new results, 150 ms, held at 0 until it unmounts, letting clicks through', () => {
    expect(decl(FILES.loader, '.leaving', 'animation')).toBe('resultsFadeOut 150ms ease-out forwards');
    expect(decl(FILES.loader, '.leaving', 'pointer-events')).toBe('none');
  });

  it('lays the fading skeleton over the dimmed results, on the page background, until it takes their place', () => {
    expect(decl(FILES.loader, '.root', 'position')).toBe('relative');
    // The results are their own stacking context, so the card avatar (z-index 1 below 1024px) stays under the skeleton.
    expect(decl(FILES.loader, '.results', 'isolation')).toBe('isolate');
    expect(decl(FILES.loader, '.covering', 'position')).toBe('absolute');
    expect(['top', 'right', 'left'].map((side) => decl(FILES.loader, '.covering', side))).toEqual(['0', '0', '0']);
    expect(decl(FILES.loader, '.covering', 'background')).toBe('#f1f5f9');
  });

  it('gives each skeleton tile the height of a member card: 162px, 206px from 1024, 230px signed in', () => {
    const WIDE = '@media (min-width: 1024px)';
    expect(decl(FILES.list, '.skeletonTile', 'height')).toBe('162px');
    expect(decl(FILES.list, '.skeletonTile', 'height', WIDE)).toBe('206px');
    expect(decl(FILES.list, '.skeletonGridSignedIn > .skeletonTile', 'height', WIDE)).toBe('230px');
    expect(decl(FILES.list, '.skeletonTile > span', 'height')).toBe('100%');
  });

  it('quick-filter pills: border and colour at 150 ms, like the rest of the page', () => {
    expect(decl(FILES.pills, '.pill', 'transition')).toBe('border-color 150ms ease, color 150ms ease');
  });

  it('Button names the properties its variants change, at 150 ms', () => {
    expect(decl(FILES.button, '.root', 'transition')).toBe(
      'background-color 150ms ease, border-color 150ms ease, color 150ms ease, opacity 150ms ease',
    );
    const changed = new Set(
      rules(FILES.button)
        .filter((r) => /:(hover|active|disabled)/.test(r.selector))
        .flatMap((r) => Object.keys(r.decls))
        .filter((p) => p !== 'cursor')
        .map((p) => (p === 'background' ? 'background-color' : p)),
    );
    for (const property of changed) {
      expect(decl(FILES.button, '.root', 'transition')).toContain(`${property} 150ms`);
    }
  });

  it('fades the next page of cards in, 150 ms ease-out, with no stagger', () => {
    expect(decl(FILES.list, '.appended', 'animation')).toBe('appendedFadeIn 150ms ease-out');
    expect(rules(FILES.list).some((r) => 'animation-delay' in r.decls)).toBe(false);
  });

  it('member card: the hover ring for a mouse only, 150 ms; a 0.98 press, 100 ms ease-out', () => {
    expect(decl(FILES.card, '.root', 'transition')).toBe('box-shadow 150ms ease, transform 100ms ease-out');
    expect(decl(FILES.card, '.root:hover', 'box-shadow')).toBeUndefined();
    expect(decl(FILES.card, '.root:hover', 'box-shadow', MOUSE)).toMatch(/^0 0 0 2px /);
    expect(decl(FILES.card, '.root:active', 'transform')).toBe('scale(0.98)');
  });

  it('sort menu: grows from 0.95 in 150 ms on the strong ease-out, leaves in 120 ms, keyboard opens are instant', () => {
    expect(decl(FILES.sort, '.menu', 'transition')).toBe(`transform 150ms ${QUINT}, opacity 150ms ${QUINT}`);
    expect(decl(FILES.sort, '.menu[data-starting-style], .menu[data-ending-style]', 'transform')).toBe('scale(0.95)');
    expect(decl(FILES.sort, '.menu[data-ending-style]', 'transition-duration')).toBe('120ms');
    expect(decl(FILES.sort, '.menu[data-instant]', 'transition')).toBe('none');
  });

  it('filter sheet and backdrop: 250 ms in, 200 ms out, one curve; the sheet slides down and fades on the way out', () => {
    expect(decl(FILES.sheet, '.dialogPopup', 'transition')).toBe(`transform 250ms ${QUINT}, opacity 250ms ${QUINT}`);
    expect(decl(FILES.sheet, '.dialogBackdrop', 'transition')).toBe(`opacity 250ms ${QUINT}`);
    expect(decl(FILES.sheet, '.dialogPopup[data-starting-style]', 'transform')).toBe('translateY(100%)');
    expect(decl(FILES.sheet, '.dialogPopup[data-ending-style]', 'transform')).toBe('translateY(100%)');
    expect(decl(FILES.sheet, '.dialogPopup[data-ending-style]', 'opacity')).toBe('0');
    expect(decl(FILES.sheet, '.dialogPopup[data-ending-style]', 'transition-duration')).toBe('200ms');
    expect(decl(FILES.sheet, '.dialogBackdrop[data-ending-style]', 'transition-duration')).toBe('200ms');
    expect(rules(FILES.sheet).some((r) => r.decls.animation)).toBe(false);
  });

  it('range thumb: grows to 1.1 on a mouse hover only, 150 ms, and no longer on press', () => {
    expect(decl(FILES.slider, '.Thumb', 'transition')).toBe('scale 150ms ease');
    expect(decl(FILES.slider, '.Thumb:hover', 'scale', MOUSE)).toBe('1.1');
    expect(decl(FILES.slider, '.sliderThumb', 'transition')).toBe('transform 150ms ease');
    expect(decl(FILES.slider, '.sliderThumb:hover', 'transform', MOUSE)).toBe('scale(1.1)');
    expect(decl(FILES.slider, '.sliderThumb:hover', 'transform')).toBeUndefined();
    expect(decl(FILES.slider, '.sliderThumb:active', 'transform')).toBeUndefined();
  });

  it('one copy of the filter sheet styles is left: the dead copies are gone', () => {
    expect(rules(FILES.controls).some((r) => r.selector.startsWith('.dialog'))).toBe(false);
    const deadCopy = 'components/page/members/MembersFilter/MembersMobileFilters/MembersMobileFilters.module.scss';
    expect(fs.existsSync(path.join(root, deadCopy))).toBe(false);
  });
});

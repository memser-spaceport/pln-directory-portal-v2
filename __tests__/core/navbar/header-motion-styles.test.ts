/**
 * @jest-environment node
 */
/**
 * LAB-3652: the header, nav and mobile bottom nav stay still under reduced motion. jsdom applies no stylesheet, so
 * these compile the SCSS (and the styled-jsx blocks) and read the rules.
 */
import fs from 'fs';
import path from 'path';
import * as sass from 'sass';

const root = process.cwd();
const C = 'components/core';

/** Each file with the transitions it has with reduced motion off, by selector. */
const FILES: Record<string, Record<string, string>> = {
  [`${C}/navbar/NavBar.module.scss`]: {
    '.Icon': 'transform 0.2s ease',
    '.Content': 'opacity calc(var(--duration) * 0.5) ease, transform var(--duration) var(--easing)',
    '.Arrow': 'left calc(var(--duration)) var(--easing)',
  },
  [`${C}/navbar/components/LoginBtn/LoginButton.module.scss`]: { '.root': 'filter 0.2s ease' },
  [`${C}/navbar/components/AccountMenu/AccountMenu.module.scss`]: { '.Popup': 'transform 150ms, opacity 150ms' },
  [`${C}/navbar/components/NotificationsMenu/NotificationsMenu.module.scss`]: {
    '.Popup': 'transform 150ms, opacity 150ms',
  },
  [`${C}/navbar/components/PlaaTopBannerCarousel/PlaaTopBannerCarousel.module.scss`]: {},
  [`${C}/mcp-hints/McpLaunchBar.module.scss`]: { '.launchCta svg': 'transform 0.15s ease' },
  [`${C}/MobileBottomNav/MobileBottomNav.module.scss`]: {
    '.wrapper': 'transform 0.2s ease',
    '.menuItem': 'background-color 0.2s ease',
  },
  [`${C}/NotificationBell/NotificationBell.module.scss`]: {
    '.bellButton': 'background-color 0.15s ease, box-shadow 0.15s ease',
  },
  [`${C}/UpdatesPanel/UpdatesPanel.module.scss`]: {
    '.closeButton': 'background-color 0.15s ease',
    '.signUpLink': 'color 0.15s ease',
    '.viewAllLink': 'color 0.15s ease',
  },
  [`${C}/UpdatesPanel/ViewSwitch/ViewSwitch.module.scss`]: {
    '.segmentedBtn': 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
  },
  [`${C}/UpdatesPanel/HeaderSearch/HeaderSearch.module.scss`]: {
    '.searchToggle': 'background 0.12s ease, border-color 0.12s ease, color 0.12s ease',
  },
  [`${C}/UpdatesPanel/NotificationItem/NotificationItem.module.scss`]: {
    '.notificationItem': 'background-color 0.15s ease, border-color 0.15s ease',
  },
  [`${C}/UpdatesPanel/NotificationItem/components/NotificationFooter/NotificationFooter.module.scss`]: {
    '.actionLink': 'color 0.15s ease',
  },
  [`${C}/navbar/join-network.tsx`]: {
    '.jn__options__item__cn:hover': 'background-color 0.2s ease, border-radius 0.2s ease',
  },
  [`${C}/navbar/userProfile.tsx`]: {
    '.profile__profileimagesection__ddown__settings:hover': 'background-color 0.2s ease, border-radius 0.2s ease',
    '.profile__profieimagesection__ddown__louts:hover': 'background-color 0.2s ease, border-radius 0.2s ease',
  },
  [`${C}/navbar/husky-link.tsx`]: {},
  [`${C}/application-search/components/SearchResultsSection/SearchResultsSection.module.scss`]: {
    '.foundItem': 'border-color 0.2s ease-out, background-color 0.2s ease-out, box-shadow 0.2s ease-out',
    '.contentWrapper': 'background 0.2s ease-out',
  },
  [`${C}/application-search/components/SearchCategories/SearchCategories.module.scss`]: {
    '.categoryBadge': 'border-color 0.2s ease',
    '.aiBadge': 'border-color 0.2s ease',
  },
};

const REDUCE = '@media (prefers-reduced-motion: reduce)';
const MOTION = ['transition', 'transition-property', 'animation'] as const;

type Rule = { selector: string; media: string; decls: Record<string, string> };

/** The flat list of style rules of a compiled sheet, in order, each with the `@media` it sits in ('' for none). */
function rules(file: string): Rule[] {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const scss = file.endsWith('.tsx') ? (source.match(/<style jsx>\s*\{`([\s\S]*?)`\}\s*<\/style>/)?.[1] ?? '') : source;
  const css = sass.compileString(scss, {
    loadPaths: [path.dirname(path.join(root, file)), root],
    style: 'expanded',
  }).css;
  const out: Rule[] = [];
  const stack: string[] = [];
  let buffer = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\/|@charset[^;]*;/g, '')) {
    if (char === '{') {
      stack.push(buffer.trim());
      buffer = '';
    } else if (char === '}') {
      const head = stack.pop() ?? '';
      if (!head.startsWith('@') && !stack.some((s) => s.startsWith('@keyframes'))) {
        const decls: Record<string, string> = {};
        for (const decl of buffer.split(';')) {
          const at = decl.indexOf(':');
          if (at > 0)
            decls[decl.slice(0, at).trim()] = decl
              .slice(at + 1)
              .trim()
              .replace(/\s+/g, ' ');
        }
        out.push({ selector: head.trim(), media: stack.filter((s) => s.startsWith('@media')).join(' '), decls });
      }
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return out;
}

describe('header and navigation motion styles (LAB-3652)', () => {
  it.each(Object.keys(FILES))('%s: names its transitions, never `all`', (file) => {
    for (const rule of rules(file)) {
      expect(rule.decls.transition ?? '').not.toMatch(/\ball\b/);
    }
  });

  it.each(Object.keys(FILES))('%s: switches off every transition and animation under reduced motion', (file) => {
    const all = rules(file);
    let animated = 0;
    all.forEach((rule, index) => {
      if (rule.media === REDUCE) return;
      for (const property of MOTION) {
        if (!rule.decls[property] || rule.decls[property] === 'none') continue;
        animated += 1;
        const kind = property === 'animation' ? 'animation' : 'transition';
        // After the rule it overrides: the selectors are equal, so order decides.
        const off = all
          .slice(index + 1)
          .find((r) => r.media === REDUCE && r.selector === rule.selector && r.decls[kind] === 'none');
        expect([rule.selector, kind, Boolean(off)]).toEqual([rule.selector, kind, true]);
      }
    });
    expect(animated).toBeGreaterThan(0);
  });

  it.each(Object.entries(FILES))('%s: keeps its transitions with reduced motion off', (file, expected) => {
    const all = rules(file);
    for (const [selector, transition] of Object.entries(expected)) {
      const found = all.filter((r) => r.selector === selector && r.media === '' && r.decls.transition);
      expect([selector, found.at(-1)?.decls.transition]).toEqual([selector, transition]);
    }
  });
});

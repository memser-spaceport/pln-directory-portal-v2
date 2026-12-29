/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

import { TAB_INDICATOR_SLIDE } from '@/components/common/Tabs/indicatorMotion';

/* LAB-3481: common/Tabs' indicator (CSS) and PillSwitch's pill (framer-motion) slide the same way. */
const root = process.cwd();
const css = sass.compile(path.join(root, 'components/common/Tabs/Tabs.module.scss'), { loadPaths: [root] }).css;
const indicator = /(?:^|\n)\.indicator \{([^}]*)\}/.exec(css)?.[1] ?? '';

it('gives common/Tabs the same duration and easing as TAB_INDICATOR_SLIDE', () => {
  expect(TAB_INDICATOR_SLIDE).toEqual({ duration: 0.2, ease: 'easeInOut' });
  expect(indicator).toContain(`transition-duration: ${TAB_INDICATOR_SLIDE.duration * 1000}ms;`);
  expect(indicator).toContain('transition-timing-function: ease-in-out;');
});

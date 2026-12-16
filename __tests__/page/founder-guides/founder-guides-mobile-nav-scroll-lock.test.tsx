import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import FounderGuidesMobileNav from '@/components/page/founder-guides/FounderGuidesMobileNav/FounderGuidesMobileNav';

jest.mock('@/analytics/founder-guides.analytics', () => ({
  useFounderGuidesAnalytics: () => ({ trackMobileNavOpened: jest.fn() }),
}));
jest.mock('@/components/page/founder-guides/ArticlesSidebar/ArticlesSidebar', () => ({
  __esModule: true,
  default: () => <nav>guides</nav>,
}));
jest.mock('@/hooks/useMobileNavVisibility', () => ({ useMobileNavVisibility: () => {} }));

/**
 * The drawer locks page scroll through the shared counted body lock (body is
 * the scroll container), not a class on html.
 */
describe('FounderGuidesMobileNav scroll lock', () => {
  beforeAll(() => {
    window.matchMedia =
      window.matchMedia ||
      ((() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as never);
  });

  afterEach(() => {
    document.body.removeAttribute('style');
  });

  it('locks body while the drawer is open and gives it back on close', () => {
    document.body.style.overflow = 'auto';
    render(
      <FounderGuidesMobileNav>
        <p>page</p>
      </FounderGuidesMobileNav>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.documentElement).not.toHaveClass('drawer-scroll-lock');

    fireEvent.click(screen.getByRole('button', { name: 'Close navigation menu' }));
    expect(document.body.style.overflow).toBe('auto');
  });
});

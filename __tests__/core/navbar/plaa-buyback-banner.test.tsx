import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

jest.mock('next/navigation', () => ({
  usePathname: () => '/alignment-asset/overview',
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/services/rbac/hooks/usePlaaAccess', () => ({
  usePlaaAccess: () => ({ canView: true, isLoading: false, isError: false }),
}));

jest.mock('@/analytics/alignment-assets.analytics', () => ({
  useAlignmentAssetsAnalytics: () => ({ onBannerButtonClicked: jest.fn() }),
}));

import { PlaaBuybackBanner } from '@/components/core/navbar/components/PlaaBuybackBanner';

const bidLink = () => screen.queryByRole('link', { name: /bid/i });

describe('PlaaBuybackBanner during the December window (Dec 10 to Dec 15, 12pm ET)', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ['before the window opens at noon ET on Dec 10', '2026-12-10T16:30:00Z'],
    ['after the window closes at noon ET on Dec 15', '2026-12-15T17:00:01Z'],
    ['during the September window', '2026-09-25T16:00:00Z'],
  ])('shows nothing %s', (_label, now) => {
    jest.useFakeTimers({ now: new Date(now) });
    render(<PlaaBuybackBanner />);
    expect(bidLink()).not.toBeInTheDocument();
  });

  it.each([
    ['just after noon ET on Dec 10', '2026-12-10T17:00:01Z'],
    ['in the last hour before noon ET on Dec 15', '2026-12-15T16:30:00Z'],
  ])('links to the auction %s', (_label, now) => {
    jest.useFakeTimers({ now: new Date(now) });
    render(<PlaaBuybackBanner />);
    expect(bidLink()).toHaveAttribute('href', 'https://auction-interface.fly.dev/');
  });
});

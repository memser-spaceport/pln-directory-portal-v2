import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import PlaaLayoutWrapper from '@/components/page/aligement-assets/plaa-layout-wrapper';

let mockPathname = '/alignment-asset/overview';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/analytics/alignment-assets.analytics', () => ({
  useAlignmentAssetsAnalytics: () => ({
    onMobileNavMenuClicked: jest.fn(),
    onMobileNavMenuClosed: jest.fn(),
    onNavMenuClicked: jest.fn(),
  }),
}));

let mockAccess = { canView: false, canBrowse: true, isLoading: false, isError: false };
jest.mock('@/services/rbac/hooks/usePlaaAccess', () => ({
  usePlaaAccess: () => mockAccess,
}));

beforeAll(() => {
  window.scrollTo = jest.fn();
});

beforeEach(() => {
  mockPathname = '/alignment-asset/overview';
  mockAccess = { canView: false, canBrowse: true, isLoading: false, isError: false };
});

const mobileMenu = () => screen.queryByRole('dialog');

test('closes the open mobile menu when the user navigates to another page', () => {
  const { rerender } = render(<PlaaLayoutWrapper>page</PlaaLayoutWrapper>);
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(mobileMenu()).toBeInTheDocument();

  mockPathname = '/alignment-asset/activities';
  rerender(<PlaaLayoutWrapper>page</PlaaLayoutWrapper>);

  expect(mobileMenu()).not.toBeInTheDocument();
});

test('keeps the mobile menu open while the page stays the same', () => {
  const { rerender } = render(<PlaaLayoutWrapper>page</PlaaLayoutWrapper>);
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

  rerender(<PlaaLayoutWrapper>other child</PlaaLayoutWrapper>);

  expect(mobileMenu()).toBeInTheDocument();
});

test('hides the PLAA menu from a signed-in user without PLAA access', () => {
  mockAccess = { canView: false, canBrowse: false, isLoading: false, isError: false };
  render(<PlaaLayoutWrapper isLoggedIn>page</PlaaLayoutWrapper>);

  expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument();
});

test('shows the PLAA menu to a guest', () => {
  render(<PlaaLayoutWrapper isLoggedIn>page</PlaaLayoutWrapper>);

  expect(screen.getByRole('complementary')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument();
});

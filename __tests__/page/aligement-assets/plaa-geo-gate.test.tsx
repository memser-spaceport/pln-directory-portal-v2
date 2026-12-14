import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { PlaaGeoGate } from '@/components/page/aligement-assets/plaa-geo-gate';

const mockAccess = jest.fn();
jest.mock('@/services/rbac/hooks/usePlaaAccess', () => ({
  usePlaaAccess: () => mockAccess(),
}));

const access = (overrides: Partial<{ canBrowse: boolean; isLoading: boolean; isError: boolean }>) => ({
  canView: false,
  canBrowse: false,
  isLoading: false,
  isError: false,
  ...overrides,
});

describe('PlaaGeoGate', () => {
  it('shows the page to a member or guest', () => {
    mockAccess.mockReturnValue(access({ canBrowse: true }));
    render(<PlaaGeoGate isLoggedIn>page</PlaaGeoGate>);

    expect(screen.getByText('page')).toBeInTheDocument();
  });

  it('tells a signed-in user without PLAA access whom to contact', () => {
    mockAccess.mockReturnValue(access({}));
    render(<PlaaGeoGate isLoggedIn>page</PlaaGeoGate>);

    expect(screen.queryByText('page')).not.toBeInTheDocument();
    expect(screen.getByText('PLAA is currently not available for your account.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'plaa-wg@plrs.xyz' })).toHaveAttribute('href', 'mailto:plaa-wg@plrs.xyz');
  });

  it('renders nothing while access is loading, so the message never flashes at a guest', () => {
    mockAccess.mockReturnValue(access({ isLoading: true }));
    const { container } = render(<PlaaGeoGate isLoggedIn>page</PlaaGeoGate>);

    expect(container).toBeEmptyDOMElement();
  });

  it('does not show the page when the access lookup failed', () => {
    mockAccess.mockReturnValue(access({ isError: true }));
    render(<PlaaGeoGate isLoggedIn>page</PlaaGeoGate>);

    expect(screen.queryByText('page')).not.toBeInTheDocument();
    expect(screen.getByText(/could not check your PLAA access/i)).toBeInTheDocument();
  });

  it('leaves signed-out visitors to the login redirect', () => {
    mockAccess.mockReturnValue(access({}));
    render(<PlaaGeoGate isLoggedIn={false}>page</PlaaGeoGate>);

    expect(screen.getByText('page')).toBeInTheDocument();
  });
});

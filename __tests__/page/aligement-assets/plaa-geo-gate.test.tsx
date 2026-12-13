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

  it('tells a signed-in user without PLAA access which locations PLAA is open to', () => {
    mockAccess.mockReturnValue(access({}));
    render(<PlaaGeoGate isLoggedIn>page</PlaaGeoGate>);

    expect(screen.queryByText('page')).not.toBeInTheDocument();
    expect(
      screen.getByText(/only available to LabOS members in the US, Germany, Switzerland and Portugal/),
    ).toBeInTheDocument();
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

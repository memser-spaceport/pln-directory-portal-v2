/**
 * LAB-3547 (R8): the M1 email's "Keep your profile up to date with LabOS agent" link, `/members/<uid>?agent=profile`,
 * opens the agent with "Your profile" as context, only for that member and only with agent access.
 */
import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockSearchParams = { current: new URLSearchParams() };
jest.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams.current,
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/members/m-alex',
}));

const mockAccess = { current: true };
jest.mock('@/services/labos-agent/hooks/useLabosAgentAccess', () => ({
  useLabosAgentAccess: () => mockAccess.current,
}));

import { MemberAgentFromLink } from '@/components/page/member-details/MemberAgentFromLink';
import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

const ALEX = { uid: 'm-alex' } as IUserInfo;
const OTHER = { uid: 'm-other' } as IUserInfo;

const initialAgent = useLabosAgentStore.getState();

function arrive(search: string) {
  window.history.replaceState(null, '', `/members/m-alex${search}`);
  mockSearchParams.current = new URLSearchParams(search);
}

beforeEach(() => {
  useLabosAgentStore.setState(initialAgent, true);
  useCurrentUserStore.setState({ currentUser: ALEX, isHydrated: true });
  mockAccess.current = true;
  arrive('?agent=profile&utm_source=activation_email&utm_campaign=m1');
});

describe('MemberAgentFromLink (LAB-3547)', () => {
  it('opens the agent once on the own profile, with "Your profile" and the activation-email entry point', () => {
    const { container } = render(
      <StrictMode>
        <MemberAgentFromLink profileUid="m-alex" />
      </StrictMode>,
    );

    const state = useLabosAgentStore.getState();
    expect(container).toBeEmptyDOMElement();
    expect(state.isOpen).toBe(true);
    expect(state.context).toEqual({ page: 'profile', label: 'Your profile' });
    expect(state.session?.entryPoint).toBe('activation-email');
  });

  it('puts "Update my profile: " in the composer, as the "Update my profile" chip does', () => {
    render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().prefill).toBe('Update my profile: ');
  });

  it('drops only `agent` from the address bar, keeping the utm fields, so a reload shows the plain profile', () => {
    render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(window.location.pathname).toBe('/members/m-alex');
    expect(window.location.search).toBe('?utm_source=activation_email&utm_campaign=m1');
  });

  it('never opens the agent on someone else’s profile', () => {
    useCurrentUserStore.setState({ currentUser: OTHER, isHydrated: true });

    render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(false);
    expect(window.location.search).not.toContain('agent=');
  });

  it('does nothing without the param', () => {
    arrive('');

    render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(false);
  });

  it('does nothing for another value of the param', () => {
    arrive('?agent=intro');

    render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(false);
    expect(window.location.search).toBe('?agent=intro');
  });

  it('waits for access: an early "no" (the gate’s server snapshot on hydration) is not final', () => {
    mockAccess.current = false;
    const { rerender } = render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(false);
    expect(window.location.search).toContain('agent=profile');

    mockAccess.current = true;
    rerender(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(true);
    expect(useLabosAgentStore.getState().session?.entryPoint).toBe('activation-email');
  });

  it('opens nothing for a member without agent access', () => {
    mockAccess.current = false;

    render(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(false);
  });

  it('opens only once: after the member closes it, a later access check does not reopen it', () => {
    const { rerender } = render(<MemberAgentFromLink profileUid="m-alex" />);
    useLabosAgentStore.getState().actions.closeAgent();

    // The access query answers again (a refetch that failed, then one that passed).
    mockAccess.current = false;
    rerender(<MemberAgentFromLink profileUid="m-alex" />);
    mockAccess.current = true;
    rerender(<MemberAgentFromLink profileUid="m-alex" />);

    expect(useLabosAgentStore.getState().isOpen).toBe(false);
  });
});

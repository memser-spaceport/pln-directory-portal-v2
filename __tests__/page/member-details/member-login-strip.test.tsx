import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { MemberProfileLoginStrip } from '@/components/page/member-details/member-details-login-strip';
import { IMember } from '@/types/members.types';

jest.mock('@/analytics/auth.analytics', () => ({
  useAuthAnalytics: () => ({ onLoginBtnClicked: jest.fn() }),
}));
jest.mock('@/components/core/login/utils', () => ({
  useLoginRedirect: () => jest.fn(),
}));

/* LAB-3609: signed out, this strip is the member page's only login prompt, so it is one short line. */
describe('MemberProfileLoginStrip', () => {
  it('asks to log in in one short line', () => {
    const { container } = render(<MemberProfileLoginStrip member={{ name: 'Ada Lovelace' } as IMember} />);

    expect(container.querySelector('p')).toHaveTextContent(/^Login to see Ada Lovelace's full profile\.$/);
    expect(screen.queryByText(/limited profile/)).not.toBeInTheDocument();
    expect(screen.queryByText(/social profiles/)).not.toBeInTheDocument();
  });
});

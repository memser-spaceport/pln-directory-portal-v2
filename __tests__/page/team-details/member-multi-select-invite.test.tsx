import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { MemberMultiSelect } from '@/components/page/team-details/TeamMembers/components/TeamMembersAdd/components/MemberMultiSelect/MemberMultiSelect';

// LAB-3398 R15: the team "Add New" member search says "Invite them." when no member matches.

const OPTIONS = [
  { label: 'Test Member One', value: 'm1' },
  { label: 'Test Member Two', value: 'm2' },
];

function open(props: { options?: typeof OPTIONS; inviteReady?: boolean } = {}) {
  render(<MemberMultiSelect label="Members" options={OPTIONS} value={[]} onChange={jest.fn()} {...props} />);
  fireEvent.click(screen.getByText('Search and select members'));
}

describe('MemberMultiSelect invite copy (LAB-3398 R15)', () => {
  it('shows one "Invite them." link to /settings/invite when no member matches', () => {
    open();
    fireEvent.change(screen.getByPlaceholderText('Search Anything'), { target: { value: 'zzqx' } });

    expect(screen.getByTestId('member-select-invite')).toHaveTextContent(
      'Can’t find them? They may not be on LabOS yet. Invite them.',
    );
    const links = screen.getAllByRole('link', { name: 'Invite them.' });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/settings/invite');
    expect(screen.queryByText('No members found')).not.toBeInTheDocument();
    // Only one invite CTA: the legacy footer link is hidden in this state.
    expect(screen.queryByRole('link', { name: 'Invite them first' })).not.toBeInTheDocument();
  });

  it('shows no invite while members match', () => {
    open();
    fireEvent.change(screen.getByPlaceholderText('Search Anything'), { target: { value: 'test' } });

    expect(screen.queryByTestId('member-select-invite')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Invite them first' })).toHaveAttribute('href', '/sign-up');
  });

  it('keeps "No members found" for a blank search with no eligible members', () => {
    open({ options: [] });
    fireEvent.change(screen.getByPlaceholderText('Search Anything'), { target: { value: '   ' } });

    expect(screen.getByText('No members found')).toBeInTheDocument();
    expect(screen.queryByTestId('member-select-invite')).not.toBeInTheDocument();
  });

  it('keeps "No members found" while the member list is pending or absent', () => {
    open({ options: [], inviteReady: false });
    fireEvent.change(screen.getByPlaceholderText('Search Anything'), { target: { value: 'zzqx' } });

    expect(screen.getByText('No members found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Invite them first' })).toBeInTheDocument();
    expect(screen.queryByTestId('member-select-invite')).not.toBeInTheDocument();
  });
});

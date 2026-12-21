import '@testing-library/jest-dom';
import React from 'react';
import { act, render, screen } from '@testing-library/react';

import { CandidatesAnnouncement } from '@/components/page/jobs/CandidatesAnnouncement/CandidatesAnnouncement';
import { useOneTimeCallout } from '@/hooks/useOneTimeCallout';
import { useCurrentUserStore } from '@/services/auth/store';
import { useCandidatesAnnouncement } from '@/services/jobs/hooks/useCandidatePool';

jest.mock('@/hooks/useOneTimeCallout', () => ({ useOneTimeCallout: jest.fn() }));
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({ useCandidatesAnnouncement: jest.fn() }));

// Jest resolves the Pages Router's `next/dynamic`, which swallows a failed import. The app runs this one, which throws.
jest.mock('next/dynamic', () => jest.requireActual('next/dist/shared/lib/app-dynamic'));

let mockPathname = '/teams';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));

// The modal's chunk: counts its loads, and fails like a chunk that did not arrive.
const mockLoads = jest.fn();
jest.mock('@/components/page/jobs/CandidatesAnnouncement/CandidatesAnnouncementModal', () => {
  mockLoads();
  throw new Error('ChunkLoadError');
});

const settle = async () => {
  for (let i = 0; i < 5; i += 1) await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
};

/** The modal is a separate chunk (LAB-3729): fetched only when it will show, and never able to break the page. */
describe('the announcement chunk', () => {
  beforeEach(() => {
    useCurrentUserStore.setState({ currentUser: { uid: 'lead-1' } as never, isHydrated: true });
    (useOneTimeCallout as jest.Mock).mockReturnValue({ open: true, dismiss: jest.fn() });
  });

  it('is not fetched for a member who will not see the modal', async () => {
    (useCandidatesAnnouncement as jest.Mock).mockReturnValue({ data: { show: false } });
    render(<CandidatesAnnouncement />);
    await settle();
    expect(mockLoads).not.toHaveBeenCalled();
  });

  it('is not fetched on the Candidates page', async () => {
    mockPathname = '/jobs/candidates';
    (useCandidatesAnnouncement as jest.Mock).mockReturnValue({ data: { show: true } });
    render(<CandidatesAnnouncement />);
    await settle();
    mockPathname = '/teams';
    expect(mockLoads).not.toHaveBeenCalled();
  });

  it('leaves the page as it is when it does not arrive', async () => {
    (useCandidatesAnnouncement as jest.Mock).mockReturnValue({ data: { show: true } });
    render(
      <>
        <p>The page</p>
        <CandidatesAnnouncement />
      </>,
    );
    await settle();
    expect(mockLoads).toHaveBeenCalled();
    expect(screen.getByText('The page')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

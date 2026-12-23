import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * LAB-3747: the CV card with the real import panel and drop zone. The host hands a replacement file to the drop zone,
 * which reads it as soon as it mounts, so a file the host does not let go of is uploaded again.
 */

jest.mock('@/components/common/Drawer', () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/member-details/ProfileDetails', () => ({ ProfileDetails: () => null }));
jest.mock('@/components/page/member-details/ExperienceDetails', () => ({ ExperienceDetails: () => null }));
jest.mock('@/components/page/member-details/ContributionsDetails', () => ({ ContributionsDetails: () => null }));
jest.mock('@/components/page/member-details/RepositoriesDetails', () => ({ RepositoriesDetails: () => null }));
jest.mock('@/components/page/member-details/ContactDetails', () => ({ ContactDetails: () => null }));
jest.mock('@/components/page/member-details/OneClickVerification/LinkedInVerificationCard', () => ({
  LinkedInVerificationCard: () => null,
}));
jest.mock('@/components/page/jobs/JobSearchStatusInput/JobSearchStatusInput', () => ({
  JobSearchStatusInput: () => null,
}));
jest.mock('@/components/common/profile/StoredCv/StoredCvSection', () => ({
  StoredCvSection: ({ onReplace }: { onReplace: (file: File) => void }) => (
    <button onClick={() => onReplace(new File(['x'], 'new.pdf', { type: 'application/pdf' }))}>[stored cv]</button>
  ),
}));

const mockRead = jest.fn();
jest.mock('@/components/page/member-details/ExperienceDetails/components/ExperienceImport/useCvImport', () => ({
  useCvImport: () => ({ parsed: null, setParsed: jest.fn(), parseAndReport: mockRead, abort: jest.fn() }),
}));
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({ onCvImportCancelled: jest.fn() }) }));
jest.mock('@/hooks/useMobileNavVisibility', () => ({ useMobileNavVisibility: jest.fn() }));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ currentUser: { uid: 'm1' } }) }));
jest.mock('@/services/members/hooks/useUpdateMemberParams', () => ({
  useUpdateMemberParams: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/services/members/hooks/useMemberExperience', () => ({
  useMemberExperience: () => ({ data: [], isLoading: false }),
}));
const mockStoredCv = jest.fn();
jest.mock('@/services/members/hooks/useStoredCv', () => ({ useStoredCv: () => mockStoredCv() }));
const MEMBER = {
  id: 'm1',
  name: 'Ada Example',
  role: 'Protocol Engineer',
  skills: [],
  jobSearchStatus: 'actively-looking',
  rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
};
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: () => ({ data: MEMBER, isLoading: false }),
}));

import { JobProfilePane } from '@/components/page/jobs/JobProfileDrawer/JobProfileDrawer';

const pane = () => (
  <JobProfilePane
    memberUid="m1"
    isLoggedIn
    pendingRoleTitle={null}
    pendingApproval={false}
    onProfileState={jest.fn()}
  />
);
const stored = (yes: boolean) =>
  mockStoredCv.mockReturnValue({ data: yes ? { url: 'https://files.test/cv.pdf' } : null, isLoading: false });

/** Long enough for the drop zone to hand over its file and for the finished bar to give way. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 400)));
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await settle();
};
const dropArea = () => screen.queryByText('Drag & drop your CV');

beforeEach(() => jest.clearAllMocks());

describe('replacing a stored CV', () => {
  beforeEach(() => stored(true));

  it('returns to the stored CV on Cancel during the read, and uploads the file once', async () => {
    mockRead.mockReturnValue(new Promise(() => {}));
    render(pane());
    await press('[stored cv]');
    expect(mockRead).toHaveBeenCalledTimes(1);

    await press('Cancel');
    expect(screen.getByText('[stored cv]')).toBeInTheDocument();
    expect(mockRead).toHaveBeenCalledTimes(1);
  });

  it('returns to the stored CV on "Try another file" instead of reading the same one', async () => {
    mockRead.mockResolvedValue({ experiences: [] });
    render(pane());
    await press('[stored cv]');
    await press('Try another file');
    expect(screen.getByText('[stored cv]')).toBeInTheDocument();
    expect(mockRead).toHaveBeenCalledTimes(1);
  });

  it('reads the same file once more on "Try again"', async () => {
    mockRead.mockRejectedValue(new Error('500'));
    render(pane());
    await press('[stored cv]');
    await press('Try again');
    expect(mockRead).toHaveBeenCalledTimes(2);
    expect(mockRead.mock.calls[1][0]).toBe(mockRead.mock.calls[0][0]);
  });
});

describe('a first upload that ends without a review', () => {
  const upload = async (container: HTMLElement) => {
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await settle();
  };

  it.each([
    ['Try again', () => Promise.reject(new Error('500'))],
    ['Try another file', () => Promise.resolve({ experiences: [] })],
  ])('keeps the message, and on "%s" shows the CV that was stored', async (action, read) => {
    stored(false);
    mockRead.mockImplementation(read);
    const { container, rerender } = render(pane());
    await upload(container);
    stored(true);
    rerender(pane());
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
    expect(screen.queryByText('[stored cv]')).not.toBeInTheDocument();

    await press(action);
    expect(screen.getByText('[stored cv]')).toBeInTheDocument();
    expect(dropArea()).not.toBeInTheDocument();
  });

  it('offers the drop area again when nothing was stored', async () => {
    stored(false);
    mockRead.mockRejectedValue(new Error('500'));
    const { container } = render(pane());
    await upload(container);
    await press('Try again');
    expect(dropArea()).toBeInTheDocument();
    expect(mockRead).toHaveBeenCalledTimes(1);
  });
});

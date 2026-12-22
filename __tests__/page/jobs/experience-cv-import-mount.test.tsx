import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import '@testing-library/jest-dom';

/**
 * Does the importer appear where it is supposed to, and stay away where it
 * isn't?
 *
 * `ExperienceDetails` is shared by the apply drawer and `/members/[id]`, and it
 * offers a different amount to each — so `cvImportSurface` is a contract, not a
 * default:
 *
 *  - `'off'` — neither control. What a host that isn't offering the import passes.
 *  - `'full'` — the drop area in the empty row **and** "Update from CV" in the
 *    header once there is something to update. The drawer's Experience host.
 *  - `'header-only'` — the header control alone, because on the member profile
 *    `MemberCvSection` carries a drop area permanently and one page must not
 *    hold two.
 *
 * This section no longer reads the stored CV itself. It used to, to stand its
 * own offer down while the resting "Your CV" card was up; both hosts answer that
 * above now — the drawer through `pickCvImportHost`, the profile page through
 * `'header-only'` — so a `useStoredCv` mock here would pin nothing and quietly
 * hold several of these cases up on a hook the component never calls.
 */

const mockExperiences = jest.fn();

jest.mock('@/services/members/hooks/useMemberExperience', () => ({
  useMemberExperience: () => mockExperiences(),
}));

jest.mock('@/services/access-control/hooks/useMemberContactsAccess', () => ({
  useMemberContactsAccess: () => ({ hasAccess: true }),
}));

jest.mock('@/hooks/useMobileNavVisibility', () => ({
  useMobileNavVisibility: jest.fn(),
}));

jest.mock('@/hooks/useIsBelowTabletLandscape', () => ({
  useIsBelowTabletLandscape: () => false,
}));

jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => mockAnalytics,
}));

const mockParse = jest.fn();
jest.mock('@/services/members/hooks/useParseCv', () => ({
  useParseCv: () => ({ parse: mockParse, abort: jest.fn(), isParsing: false, error: null }),
}));

const mockApply = jest.fn();

/* Shaped like `ApplyMemberCvImportResponseSchema` — the endpoint reports what it
   ACTUALLY did (skills unioned against the catalogue, a field filled only if the
   member's own was blank), and that is what the funnel records rather than what
   was asked for. Re-armed per test because `clearAllMocks` in the suites below
   drops the implementation along with the call log. */
const APPLY_RESULT = {
  uid: 'member-1',
  role: 'Senior Protocol Engineer',
  locationApplied: false,
  skillsAdded: ['Rust'],
  experiencesAdded: 1,
};
jest.mock('@/services/members/hooks/useApplyCvImport', () => ({
  useApplyCvImport: () => ({ mutateAsync: mockApply }),
}));

// The Places autocomplete is a network control; the review's contract with it is
// "hand me a resolved place".
jest.mock('@/components/ui/LocationSelect', () => ({
  LocationSelect: () => <div data-testid="location-select" />,
}));

const mockAnalytics = {
  onAddExperienceDetailsClicked: jest.fn(),
  onEditExperienceDetailsClicked: jest.fn(),
  onCvImportOpened: jest.fn(),
  onCvImportParseSucceeded: jest.fn(),
  onCvImportParseEmpty: jest.fn(),
  onCvImportParseFailed: jest.fn(),
  onCvImportSaved: jest.fn(),
  onCvImportSaveFailed: jest.fn(),
  onCvImportCancelled: jest.fn(),
  onMemberCustomSkillAdded: jest.fn(),
};

// The manual editor drags in react-quill and the experience server action;
// nothing here opens it.
jest.mock('@/components/page/member-details/ExperienceDetails/components/EditExperienceForm', () => ({
  EditExperienceForm: () => null,
}));

import { ExperienceDetails } from '@/components/page/member-details/ExperienceDetails';
import type { CvImportSurface } from '@/components/page/member-details/ExperienceDetails/ExperienceDetails';
import type { IMember } from '@/types/members.types';
import {
  ProfileSection,
  SectionEditLockProvider,
  SectionStatusBar,
  SectionStatusRow,
  useSectionEditLockRegistry,
} from '@/components/common/profile/SectionEditLock';

const member = {
  id: 'member-1',
  name: 'Polina Bublii',
  skills: [],
  location: null,
  teams: [],
  teamAndRoles: [],
  repositories: [],
} as unknown as IMember;

const userInfo = { uid: 'member-1', name: 'Polina Bublii', email: 'p@example.com' };

const entry = {
  uid: 'exp-1',
  memberId: 'member-1',
  title: 'Protocol Engineer',
  company: 'Lattice Compute',
  location: 'Berlin, Germany',
  startDate: '2021-03-01T00:00:00.000Z',
  endDate: '2024-01-01T00:00:00.000Z',
  isCurrent: false,
  isFlaggedByUser: false,
  description: '',
};

const renderSection = (opts: {
  surface?: CvImportSurface;
  entries?: unknown[];
  member?: IMember;
  viewer?: Record<string, unknown>;
}) => {
  mockExperiences.mockReturnValue({ data: opts.entries ?? [], isLoading: false });
  return render(
    <ExperienceDetails
      member={opts.member ?? member}
      userInfo={{ ...userInfo, ...opts.viewer } as never}
      isLoggedIn
      cvImportSurface={opts.surface}
    />,
  );
};

const dropArea = () => screen.queryByText('Drag & drop your CV');
const headerImport = () => screen.queryByRole('button', { name: /update from cv/i });

describe('CV import inside the Experience section', () => {
  beforeEach(() => jest.clearAllMocks());

  it('offers nothing when the host has not asked for it', () => {
    renderSection({ entries: [] });

    expect(dropArea()).not.toBeInTheDocument();
    expect(headerImport()).not.toBeInTheDocument();
    // The section's own empty sentence is still there — turning the importer off
    // must not take the empty state with it.
    expect(screen.getByText(/share your work history and skills/i)).toBeInTheDocument();
  });

  /* With no entries, `'off'` and `'header-only'` draw the same thing — the header
     control needs a history to refresh before it appears at all. So the case that
     actually pins `'off'` is this one: a section with rows, offering nothing. */
  it('offers nothing over an existing history either', () => {
    renderSection({ entries: [entry] });

    expect(headerImport()).not.toBeInTheDocument();
    expect(dropArea()).not.toBeInTheDocument();
    expect(screen.getByText('Protocol Engineer')).toBeInTheDocument();
  });

  it('puts the drop area itself in the empty row, with no pill to press first', () => {
    renderSection({ surface: 'full', entries: [] });

    expect(screen.getByText('Drag & drop your CV')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /upload your cv/i })).not.toBeInTheDocument();
    // Nothing to update yet.
    expect(screen.queryByRole('button', { name: /update from cv/i })).not.toBeInTheDocument();
  });

  /* LAB-3776: the note is about the reader's own file, on both of this section's mounts. */
  describe('the line under the drop area', () => {
    const FOR_ASPIRANT =
      'We read the file to fill in your experience. Founders and hiring leads of PL network teams can open it on the Candidates page. Leads of the teams you apply to see it too.';
    const FOR_OTHERS = "We read the file to fill in your experience. It isn't sent with your applications.";
    const aspirant = {
      ...member,
      rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
    } as unknown as IMember;

    it.each([
      ['a Job Aspirant', { member: aspirant }, FOR_ASPIRANT],
      ['another member', {}, FOR_OTHERS],
      [
        'an admin on a Job Aspirant’s profile',
        {
          member: aspirant,
          viewer: { uid: 'admin-1', rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] } },
        },
        FOR_OTHERS,
      ],
    ])('is true for %s in "Update from CV"', async (_name, opts, shown) => {
      renderSection({ surface: 'full', entries: [entry], ...opts });

      const tooBig = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
      Object.defineProperty(tooBig, 'size', { value: 6 * 1024 * 1024 });
      fireEvent.change(document.querySelector('input[accept=".pdf"]') as HTMLInputElement, {
        target: { files: [tooBig] },
      });

      expect(await screen.findByText(shown)).toBeInTheDocument();
    });

    it.each([
      ['a Job Aspirant', { member: aspirant }, FOR_ASPIRANT],
      ['another member', {}, FOR_OTHERS],
    ])('is true for %s in the empty row', (_name, opts, shown) => {
      renderSection({ surface: 'full', entries: [], ...opts });

      expect(screen.getByText(shown)).toBeInTheDocument();
    });
  });

  it('moves the offer to the header once there is a history to refresh', () => {
    renderSection({ surface: 'full', entries: [entry] });

    expect(screen.getByRole('button', { name: /update from cv/i })).toBeInTheDocument();
    // The empty row is gone, and its pill with it — an import offer standing
    // over a history someone has already written is nagging.
    expect(screen.queryByRole('button', { name: /upload your cv/i })).not.toBeInTheDocument();
    expect(screen.getByText('Protocol Engineer')).toBeInTheDocument();
  });

  /**
   * The pair, and which of the two is the loud one.
   *
   * `HeaderActionBtn` is brand blue by default, which is right when it is alone
   * in the slot and wrong beside `AddButton`: two blue text controls read as
   * peers, and Add is what the section is for while this is a shortcut to it.
   * Asserted on the class rather than a computed colour because jsdom does not
   * load the stylesheet — what is being guarded is that the override is still
   * being applied, not what it resolves to.
   */
  it('keeps the CV shortcut quieter than Add', () => {
    renderSection({ surface: 'full', entries: [entry] });

    const update = screen.getByRole('button', { name: /update from cv/i });
    expect(update.className).toMatch(/quietHeaderAction/);
  });

  /**
   * The review card reads a found row back as "March 2021 — Present"; the same
   * row a moment later in this list used to say "March 2021 - Present". One
   * range, two punctuations, depending only on whether it had been saved yet.
   */
  it('punctuates a saved date range the way the review card did', () => {
    renderSection({ surface: 'full', entries: [entry] });

    expect(screen.getByText(/March 2021 — January 2024/)).toBeInTheDocument();
  });

  it('keeps Add reachable in both states', () => {
    const { unmount } = renderSection({ surface: 'full', entries: [] });
    expect(screen.getByRole('button', { name: /add/i })).toBeInTheDocument();
    unmount();

    renderSection({ surface: 'full', entries: [entry] });
    expect(screen.getByRole('button', { name: /^add$/i })).toBeInTheDocument();
  });

  it('cancelling a header-driven read returns to the experience list', async () => {
    mockParse.mockReturnValue(new Promise(() => {}));
    renderSection({ surface: 'full', entries: [entry] });

    const cv = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(cv, 'size', { value: 1024 });
    const input = document.querySelector('input[accept=".pdf"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [cv] } });

    expect(await screen.findByText(/Reading cv.pdf/)).toBeInTheDocument();

    const cancels = screen.getAllByRole('button', { name: /^cancel$/i });
    fireEvent.click(cancels[cancels.length - 1]);

    expect(await screen.findByText('Protocol Engineer')).toBeInTheDocument();
    expect(screen.queryByText(/Reading cv.pdf/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /update from cv/i })).toBeInTheDocument();
    expect(mockAnalytics.onCvImportCancelled).toHaveBeenCalledWith('reading');
  });
});

describe('the whole way through: drop a file, review it, save it', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApply.mockResolvedValue(APPLY_RESULT);
  });

  const parsedProfile = {
    /* Every parse result carries the row it came from — `applyCvImport` keys the
       write on it. */
    importUid: 'import-1',
    role: 'Senior Protocol Engineer',
    location: 'Berlin, Germany',
    skills: ['Rust'],
    experiences: [
      {
        key: 'p1',
        title: 'Senior Protocol Engineer',
        company: 'Lattice Compute',
        description: '',
        startDate: '2021-03',
        endDate: null,
        isCurrent: true,
        location: 'Berlin, Germany',
      },
    ],
  };

  /* No pill to press first — the empty row IS the drop area now. */
  const dropCv = () => {
    const cv = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(cv, 'size', { value: 1024 });
    const box = screen.getByText('Drag & drop your CV').closest('div')!.parentElement!;
    fireEvent.drop(box, { dataTransfer: { files: [cv] } });
  };

  it('posts a payload with no React keys on it, and reports the save', async () => {
    mockParse.mockResolvedValue(parsedProfile);
    renderSection({ surface: 'full', entries: [] });

    dropCv();

    // The review card took over the section.
    expect(await screen.findByText('Review your experience')).toBeInTheDocument();
    expect(mockAnalytics.onCvImportParseSucceeded).toHaveBeenCalledWith(
      expect.objectContaining({ experiences_found: 1, has_role: true }),
    );

    /* The review card has two Saves — the header's, and the sticky bar that is the
       only one at mobile widths. What a press does is identical for both, so these
       press the header's; the bar has its own case in `cv-import-review`. */
    fireEvent.click(screen.getAllByRole('button', { name: /^save$/i })[0]);

    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));

    const payload = mockApply.mock.calls[0][0];
    // `key` is React bookkeeping. This is the boundary where it dies.
    expect(payload.experiences[0]).not.toHaveProperty('key');
    expect(payload.experiences[0].title).toBe('Senior Protocol Engineer');
    expect(payload.role).toBe('Senior Protocol Engineer');
    /* Which parse is being agreed to. The endpoint keys the whole write on this
       and answers 409 if it is not the member's current row, so a review left
       open while a newer CV was uploaded fails instead of writing unseen rows. */
    expect(payload.importUid).toBe('import-1');
    /* Nothing was picked in the stubbed place control. `''` rather than `null`:
       the wire takes a place as TEXT and geocodes it server-side, and empty is
       how "leave the member's location alone" is said. */
    expect(payload.location).toBe('');

    expect(mockAnalytics.onCvImportSaved).toHaveBeenCalledWith(
      expect.objectContaining({ experiences_selected: 1, experiences_offered: 1, filled_role: true }),
    );
  });

  it('reports an empty read as empty, not as a failure', async () => {
    mockParse.mockResolvedValue({ ...parsedProfile, experiences: [] });
    renderSection({ surface: 'full', entries: [] });

    dropCv();

    expect(await screen.findByText(/couldn’t find any roles in that file/i)).toBeInTheDocument();
    expect(mockAnalytics.onCvImportParseEmpty).toHaveBeenCalledTimes(1);
    expect(mockAnalytics.onCvImportParseFailed).not.toHaveBeenCalled();
  });
});

function LockHost({ children }: { children: ReactNode }) {
  const lock = useSectionEditLockRegistry();
  return (
    <SectionEditLockProvider value={lock}>
      <ProfileSection name="Experience">{children}</ProfileSection>
      <SectionStatusBar />
    </SectionEditLockProvider>
  );
}

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit;

  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.callback = callback;
    this.options = options;
    FakeIntersectionObserver.instances.push(this);
  }

  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  get root() {
    return this.options.root ?? null;
  }
  rootMargin = '';
  thresholds: number[] = [];

  fireAway() {
    this.callback(
      [
        {
          boundingClientRect: {
            top: 2000,
            bottom: 2200,
            height: 200,
            left: 0,
            right: 0,
            width: 400,
            x: 0,
            y: 2000,
            toJSON: () => ({}),
          },
          rootBounds: {
            top: 0,
            bottom: 800,
            height: 800,
            left: 0,
            right: 0,
            width: 1280,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          },
          intersectionRatio: 0,
          intersectionRect: {
            top: 0,
            bottom: 0,
            height: 0,
            left: 0,
            right: 0,
            width: 0,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          },
          isIntersecting: false,
          target: document.body,
          time: 0,
        },
      ],
      this as unknown as IntersectionObserver,
    );
  }
}

describe('the floating status bar during a CV read', () => {
  const originalIO = global.IntersectionObserver;

  beforeEach(() => {
    jest.clearAllMocks();
    FakeIntersectionObserver.instances = [];
    global.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver;
    mockParse.mockReturnValue(new Promise(() => {}));
  });

  afterEach(() => {
    global.IntersectionObserver = originalIO;
  });

  const dropCv = () => {
    const cv = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(cv, 'size', { value: 1024 });
    const box = screen.getByText('Drag & drop your CV').closest('div')!.parentElement!;
    fireEvent.drop(box, { dataTransfer: { files: [cv] } });
  };

  it('appears once the Experience card is scrolled away, with Cancel and no Keep editing', async () => {
    mockExperiences.mockReturnValue({ data: [], isLoading: false });
    render(
      <LockHost>
        <ExperienceDetails member={member} userInfo={userInfo as never} isLoggedIn cvImportSurface="full" />
      </LockHost>,
    );

    dropCv();

    expect(await screen.findByText(/Reading cv.pdf/)).toBeInTheDocument();
    await waitFor(() => expect(FakeIntersectionObserver.instances.length).toBeGreaterThan(0));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    FakeIntersectionObserver.instances.at(-1)!.fireAway();

    expect(await screen.findByRole('status')).toHaveTextContent(/Reading cv.pdf/);
    expect(screen.getAllByText(/Usually takes about 10 seconds/).length).toBeGreaterThan(1);
    expect(screen.queryByRole('button', { name: /keep editing/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^cancel$/i }).length).toBeGreaterThan(1);
  });
});

function DrawerLockHost({ children }: { children: ReactNode }) {
  const lock = useSectionEditLockRegistry();
  return (
    <SectionEditLockProvider value={lock}>
      <div data-testid="drawer-scroll" style={{ overflowY: 'auto', height: 400 }}>
        <ProfileSection name="Your CV">{children}</ProfileSection>
      </div>
      <SectionStatusRow />
    </SectionEditLockProvider>
  );
}

describe('the apply-drawer status row during a CV read', () => {
  const originalIO = global.IntersectionObserver;
  const originalStyle = window.getComputedStyle;

  beforeEach(() => {
    jest.clearAllMocks();
    FakeIntersectionObserver.instances = [];
    global.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver;
    mockParse.mockReturnValue(new Promise(() => {}));
    window.getComputedStyle = (elt: Element) => {
      if (elt instanceof HTMLElement && elt.dataset.testid === 'drawer-scroll') {
        return { overflowY: 'auto' } as CSSStyleDeclaration;
      }
      return originalStyle(elt);
    };
  });

  afterEach(() => {
    global.IntersectionObserver = originalIO;
    window.getComputedStyle = originalStyle;
  });

  const dropCv = () => {
    const cv = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(cv, 'size', { value: 1024 });
    const box = screen.getByText('Drag & drop your CV').closest('div')!.parentElement!;
    fireEvent.drop(box, { dataTransfer: { files: [cv] } });
  };

  it('appears in the footer once the CV card is scrolled away, with Cancel and no Keep editing', async () => {
    mockExperiences.mockReturnValue({ data: [], isLoading: false });
    render(
      <DrawerLockHost>
        <ExperienceDetails member={member} userInfo={userInfo as never} isLoggedIn cvImportSurface="full" />
      </DrawerLockHost>,
    );

    const scroller = screen.getByTestId('drawer-scroll');
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 400 });

    dropCv();

    expect(await screen.findByText(/Reading cv.pdf/)).toBeInTheDocument();
    await waitFor(() => expect(FakeIntersectionObserver.instances.length).toBeGreaterThan(0));
    expect(FakeIntersectionObserver.instances.at(-1)!.root).toBe(scroller);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    FakeIntersectionObserver.instances.at(-1)!.fireAway();

    expect(await screen.findByRole('status')).toHaveTextContent(/Reading cv.pdf/);
    expect(screen.getAllByText(/Usually takes about 10 seconds/).length).toBeGreaterThan(1);
    expect(screen.queryByRole('button', { name: /keep editing/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^cancel$/i }).length).toBeGreaterThan(1);
  });
});

/*
 * The one-door rule, from the Experience section's side.
 *
 * On `/members/[id]` the CV section above holds a drop area in every state — the
 * file when there is one, the box when there isn't — so this section must not
 * hold a second one. It keeps the header control, which is a different gesture:
 * a refresh of the history from a newer document, in the slot the section's own
 * actions live in.
 */
describe('the member profile’s half of the importer', () => {
  beforeEach(() => jest.clearAllMocks());

  it('leaves the empty row to the plain sentence, with no second drop area', () => {
    renderSection({ surface: 'header-only', entries: [] });

    expect(dropArea()).not.toBeInTheDocument();
    expect(screen.getByText(/share your work history and skills/i)).toBeInTheDocument();
  });

  it('still offers the header control once there is a history to refresh', () => {
    renderSection({ surface: 'header-only', entries: [entry] });

    expect(headerImport()).toBeInTheDocument();
    expect(dropArea()).not.toBeInTheDocument();
  });

  /* The header control is the whole importer here, so it has to actually open
     it — a control that only looks right is the failure this guards. */
  it('opens the importer from the header press', async () => {
    mockParse.mockReturnValue(new Promise(() => {}));
    renderSection({ surface: 'header-only', entries: [entry] });

    const cv = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(cv, 'size', { value: 1024 });
    fireEvent.change(document.querySelector('input[accept=".pdf"]') as HTMLInputElement, {
      target: { files: [cv] },
    });

    expect(await screen.findByText(/Reading cv.pdf/)).toBeInTheDocument();
  });
});

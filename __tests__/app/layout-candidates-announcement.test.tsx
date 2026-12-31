/**
 * @jest-environment node
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { EVENTS_EMBED_PATH } from '@/services/events/all-events.filters';
import { SIGN_IN_PAGE_PATH } from '@/utils/sign-in-callback';

/**
 * LAB-3729: where the root layout mounts the Candidates launch modal. The page gates are the real ones; everything else
 * the layout renders is a stand-in, and `CandidatesAnnouncement` is a marker.
 */

let mockPathname = '/teams';
let mockApps: { uid: string; path?: string; hideTopNav?: boolean }[] = [];

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('@/services/ai-apps/hooks/usePublishedAiApps', () => ({
  usePublishedAiApps: () => ({ apps: mockApps, isLoading: false }),
}));

jest.mock('next/font/google', () => ({ Inter: () => ({ className: 'inter' }) }));
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: async () => ({ userInfo: { uid: 'm1' }, isLoggedIn: true, authToken: 't' }),
}));

function mockPassThrough({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}
function mockNothing() {
  return null;
}
jest.mock('@/providers/registry', () => ({ __esModule: true, default: mockPassThrough }));
jest.mock('@/providers/QueryProvider', () => ({ __esModule: true, default: mockPassThrough }));
jest.mock('@/providers/StoreInitializer', () => ({ __esModule: true, default: mockNothing }));
jest.mock('@/providers/PushNotificationsProvider', () => ({ PushNotificationsProvider: mockPassThrough }));
jest.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: mockPassThrough }));
jest.mock('@/components/page/posthog-identifier', () => ({ __esModule: true, default: mockNothing }));
jest.mock('@/components/page/recommendations/components/RecommendationsPreloader/PostLoginRedirectHandler', () => ({
  __esModule: true,
  default: mockNothing,
}));
jest.mock('@/components/core/navbar/components/SiteHeader', () => ({ SiteHeader: mockNothing }));
jest.mock('@/components/page/onboarding/components/LoginFlowTrigger', () => ({ LoginFlowTrigger: mockNothing }));
jest.mock('@/components/core/login', () => ({ UserInfoChecker: mockNothing, UserInfoValidator: mockNothing }));
jest.mock('@/components/core/MobileBottomNav', () => ({ MobileBottomNav: mockNothing }));
jest.mock('@/components/core/DemoDayStats', () => ({ DemoDayStats: mockNothing }));
jest.mock('@/components/ContactSupport/ContactSupportOnDemand', () => ({
  ContactSupportOnDemand: () => <i data-support-dialog />,
}));
jest.mock('@/components/ContactSupport/ContactSupportUrlSync', () => ({ ContactSupportUrlSync: mockNothing }));
jest.mock('@/components/core/ScrollTopOnNavigation', () => ({ ScrollTopOnNavigation: mockNothing }));
jest.mock('@/app/ClientDynamics', () => ({
  Loader: mockNothing,
  AuthBox: mockNothing,
  ToastContainer: mockNothing,
  BroadCastChannel: mockNothing,
  MemberRegisterDialog: mockNothing,
  CookieChecker: mockNothing,
  PostHogPageview: mockNothing,
  RatingContainer: mockNothing,
  GlobalFeedback: mockNothing,
  LabosAgentRoot: mockNothing,
  CandidatesAnnouncement: () => <i data-candidates-announcement />,
}));

import RootLayout from '@/app/layout';

const mounted = async (pathname: string, part = 'data-candidates-announcement') => {
  mockPathname = pathname;
  const tree = await RootLayout({ children: <p>page</p> });
  return renderToStaticMarkup(tree).includes(part);
};

beforeEach(() => {
  mockPathname = '/teams';
  mockApps = [];
});

describe('the Candidates launch modal in the root layout', () => {
  it('is mounted on an ordinary page', async () => {
    expect(await mounted('/teams')).toBe(true);
  });

  it('is left out of the sign-in page for other apps, which shows none of the directory', async () => {
    expect(await mounted(SIGN_IN_PAGE_PATH)).toBe(false);
  });

  it('is left out of a full-page AI app (hide top navigation), as the header is', async () => {
    mockApps = [{ uid: 'app-1', path: 'full-page', hideTopNav: true }];
    expect(await mounted('/apps/full-page')).toBe(false);
  });

  it('is left out of the events embed, which other sites frame', async () => {
    expect(await mounted(EVENTS_EMBED_PATH)).toBe(false);
  });

  it('stays on an AI app that keeps the top navigation', async () => {
    mockApps = [{ uid: 'app-2', path: 'with-nav', hideTopNav: false }];
    expect(await mounted('/apps/with-nav')).toBe(true);
  });
});

describe('the support dialog in the root layout', () => {
  it('is mounted on an ordinary page, where the help button opens it', async () => {
    expect(await mounted('/teams', 'data-support-dialog')).toBe(true);
  });
});

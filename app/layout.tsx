import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.scss';
import '../styles/index.scss';
import StyledJsxRegistry from '../providers/registry';
import React, { Suspense } from 'react';

import { getCookiesFromHeaders } from '@/utils/next-helpers';
import { SOCIAL_IMAGE_URL } from '@/utils/constants';
import { getApplicationBaseUrl } from '@/utils/seo';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import QueryProvider from '@/providers/QueryProvider';
import StoreInitializer from '@/providers/StoreInitializer';
// import { SubscribeToRecoomendations } from '@/components/core/navbar/components/SubscribeToRecoomendations';
// import { OnboardingFlowTrigger } from '@/components/page/onboarding/components/OnboardingFlowTrigger';
import PostHogIdentifier from '@/components/page/posthog-identifier';
import PostLoginRedirectHandler from '@/components/page/recommendations/components/RecommendationsPreloader/PostLoginRedirectHandler';
import { SiteHeader } from '@/components/core/navbar/components/SiteHeader';
import { LoginFlowTrigger } from '@/components/page/onboarding/components/LoginFlowTrigger';
import { UserInfoChecker, UserInfoValidator } from '@/components/core/login';
import { MobileBottomNav } from '@/components/core/MobileBottomNav';
// DELETE WITH: the `design-canvas/` folder.
import { AppChromeGate } from './design-canvas/AppChromeGate';
import { EmbedChromeGate } from '@/components/core/EmbedChromeGate';
import { TopNavGate } from '@/components/core/TopNavGate';
import { SignInPageGate } from '@/components/core/SignInPageGate';
import { DemoDayStats } from '@/components/core/DemoDayStats';
import { ContactSupportOnDemand } from '@/components/ContactSupport/ContactSupportOnDemand';
import { ContactSupportUrlSync } from '@/components/ContactSupport/ContactSupportUrlSync';
import { PushNotificationsProvider } from '@/providers/PushNotificationsProvider';
import {
  Loader,
  AuthBox,
  ToastContainer,
  BroadCastChannel,
  MemberRegisterDialog,
  CookieChecker,
  PostHogPageview,
  RatingContainer,
  GlobalFeedback,
  LabosAgentRoot,
  CandidatesAnnouncement,
} from './ClientDynamics';
import { ScrollTopOnNavigation } from '@/components/core/ScrollTopOnNavigation';

const inter = Inter({ subsets: ['latin'] });

const applicationBaseUrl = getApplicationBaseUrl();

export const metadata: Metadata = {
  metadataBase: applicationBaseUrl ? new URL(applicationBaseUrl) : undefined,
  title: 'Protocol Labs Directory',
  description: 'The Protocol Labs Directory drives breakthroughs in computing to push humanity forward.',
  openGraph: {
    type: 'website',
    images: [
      {
        url: SOCIAL_IMAGE_URL,
        width: 1280,
        height: 640,
        alt: 'Protocol Labs Directory',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: [SOCIAL_IMAGE_URL],
  },
};
/**
 * Next renders the one viewport tag from this (LAB-3094). The hand-written tag it replaces was a second one, and its
 * `maximum-scale=1, user-scalable=no` stopped people from zooming in.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { userInfo, isLoggedIn, authToken } = await getCookiesFromHeaders();

  return (
    <html lang="en">
      <body className={`${inter.className} layout root`} id="body">
        <Suspense>
          <PostHogPageview />
        </Suspense>
        {/* LAB-3169: <body> is the scroller, so Next's scroll-to-top misses it. Suspense: it reads search params. */}
        <Suspense>
          <ScrollTopOnNavigation />
        </Suspense>
        <StyledJsxRegistry>
          <QueryProvider>
            <NuqsAdapter>
              <PushNotificationsProvider authToken={authToken} enabled={isLoggedIn}>
                <StoreInitializer userInfo={userInfo} />
                <PostHogIdentifier />
                <ContactSupportUrlSync isLoggedIn={isLoggedIn} />
                {/* DELETE WITH: the `design-canvas/` folder — unwrap both, keep the components. */}
                {/* The events embed (LAB-3352) is framed by other sites: none of the site's chrome on it. */}
                <EmbedChromeGate>
                  <AppChromeGate>
                    <TopNavGate>
                      {/* The sign-in page for other apps (LAB-3563) shows none of the directory's navigation. */}
                      <SignInPageGate>
                        <SiteHeader userInfo={userInfo} isLoggedIn={isLoggedIn} authToken={authToken} />
                      </SignInPageGate>
                    </TopNavGate>
                  </AppChromeGate>
                </EmbedChromeGate>
                <AuthBox isLoggedIn={isLoggedIn} />
                <EmbedChromeGate>
                  <ContactSupportOnDemand userInfo={userInfo} />
                  <AppChromeGate>
                    <SignInPageGate>
                      {/* Members only, so a signed-out visitor does not download it (LAB-3835). */}
                      {isLoggedIn ? <GlobalFeedback isLoggedIn={isLoggedIn} /> : null}
                    </SignInPageGate>
                  </AppChromeGate>
                </EmbedChromeGate>
                <DemoDayStats />
                <main className="layout__main">{children}</main>
                <EmbedChromeGate>
                  <AppChromeGate>
                    <SignInPageGate>
                      <MobileBottomNav />
                    </SignInPageGate>
                  </AppChromeGate>
                </EmbedChromeGate>
                <LabosAgentRoot />
                <Loader />
                <ToastContainer />
                <BroadCastChannel />
                <EmbedChromeGate>
                  {isLoggedIn ? (
                    <RatingContainer userInfo={userInfo} isLoggedIn={isLoggedIn} authToken={authToken} />
                  ) : null}
                </EmbedChromeGate>
                <MemberRegisterDialog />
                {/* TopNavGate: a full-page AI app (hide top navigation) has no site chrome, so no launch modal either. */}
                <EmbedChromeGate>
                  <AppChromeGate>
                    <TopNavGate>
                      <SignInPageGate>
                        <CandidatesAnnouncement />
                      </SignInPageGate>
                    </TopNavGate>
                  </AppChromeGate>
                </EmbedChromeGate>
                {/* <OnboardingFlowTrigger isLoggedIn={isLoggedIn} userInfo={userInfo} /> */}
                <LoginFlowTrigger isLoggedIn={isLoggedIn} userInfo={userInfo} />
                <PostLoginRedirectHandler isLoggedIn={isLoggedIn} />
                {/* <TeamRegisterDialog /> */}
                <UserInfoChecker uid={userInfo?.uid} />
                <UserInfoValidator userInfo={userInfo} isLoggedIn={isLoggedIn} authToken={authToken} />
                <CookieChecker isLoggedIn={isLoggedIn} />
                {/*<ReactQueryDevtools initialIsOpen={false} />*/}
              </PushNotificationsProvider>
            </NuqsAdapter>
          </QueryProvider>
        </StyledJsxRegistry>
      </body>
    </html>
  );
}

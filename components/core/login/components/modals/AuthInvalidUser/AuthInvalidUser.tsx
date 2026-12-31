'use client';

import { useToggle } from 'react-use';
import { ReactNode, useEffect, useState } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';

import { triggerLoader, getParsedValue } from '@/utils/common.utils';
import { useAuthAnalytics } from '@/analytics/auth.analytics';
import { useDemoDayAnalytics } from '@/analytics/demoday.analytics';
import { useReportAnalyticsEvent, TrackEventDto } from '@/services/demo-day/hooks/useReportAnalyticsEvent';
import { DEMO_DAY_ANALYTICS, PAGE_ROUTES } from '@/utils/constants';
import { IUserInfo } from '@/types/shared.types';
import {
  authEvents,
  InvalidEmailPayload,
  isDemoDayScopePage,
  readInvalidEmailPayload,
} from '../../../utils/authEvents';
import { useLoginRedirect } from '../../../utils/loginRedirect';
import { ModalBase } from '@/components/common/ModalBase';
import { Button } from '@/components/common/Button';
import { preloadContactSupport } from '@/components/ContactSupport/ContactSupportOnDemand';
import { useContactSupportStore } from '@/services/contact-support/store';
import { WarningCircleIcon } from '@/components/icons';
import { useGetDemoDayState } from '@/services/demo-day/hooks/useGetDemoDayState';

import s from './AuthInvalidUser.module.scss';
import { clearAllAuthCookies } from '@/utils/third-party.helper';
import { broadcastLogout } from '@/components/core/login/components/BroadcastChannel';
import { stripApplySignInParamFromUrl } from '@/services/jobs/job-apply-resume';
import { partnerSignUp } from '@/components/page/sign-in/partnerSignUp';

interface ModalContent {
  title: string;
  description: ReactNode;
  reason: string;
  /** ✕ in the corner instead of a Cancel button. */
  closeButton?: boolean;
  /** Replaces the close for the ✕, Escape and backdrop click. */
  onDismiss?: () => void;
  submit?: {
    label: ReactNode;
    onClick: () => void;
    disabled?: boolean;
  };
  footer?: ReactNode;
  onCancel?: () => void;
}

async function handleLogout() {
  await clearAllAuthCookies();
  authEvents.emit('auth:logout');
  broadcastLogout();
}

const ERROR_CONTENT: Record<string, ModalContent> = {
  linked_to_another_user: {
    title: 'Email Verification',
    description:
      'The email you provided is already used or linked to another account. If this is your email id, then login with the email id and connect this social account in profile settings page. After that you can use any of your linked accounts for subsequent logins.',
    reason: 'linked_to_another_user',
  },
  unexpected_error: {
    title: 'Something Went Wrong',
    description:
      "We couldn't complete your request due to a technical issue. Please try again or contact our support team for help.",
    reason: 'unexpected_error',
  },
  rejected_access_level: {
    title: 'Access Denied',
    description:
      'Your application to join the Protocol Labs was not approved. You may reapply in the future. If you believe this was a mistake, please contact our support team.',
    reason: 'rejected_access_level',
    onCancel: handleLogout,
  },
};

const DEFAULT_CONTENT: ModalContent = ERROR_CONTENT.unexpected_error;

/**
 * The "email not found" body (LAB-3127): names the address that was tried, then says what to do if you're new and
 * what to do if you're already a member. Without the address, the first sentence leaves it out.
 */
function EmailNotFoundDescription({ email }: { email?: string }) {
  return (
    <>
      {email ? (
        <>
          No member profile uses <strong className={s.email}>{email}</strong>.
        </>
      ) : (
        'No member profile uses this email.'
      )}{' '}
      If you&apos;re new, sign up and we&apos;ll set up your profile. If you&apos;re a member, try the email on your
      profile.
    </>
  );
}

/**
 * AuthInvalidUser - Handles auth error modal display
 *
 * Listens for 'auth-invalid-email' events and shows appropriate error modals.
 * Special handling for demo day access denied scenarios.
 */
export function AuthInvalidUser() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const { data: demoDayState } = useGetDemoDayState();
  const [open, toggleOpen] = useToggle(false);
  const { openModal } = useContactSupportStore((s) => s.actions);
  const analytics = useAuthAnalytics();
  const goToLogin = useLoginRedirect();

  const { onAccessDeniedModalShown, onAccessDeniedUserNotWhitelistedModalShown } = useDemoDayAnalytics();
  const reportAnalytics = useReportAnalyticsEvent();

  const [content, setContent] = useState<ModalContent>(DEFAULT_CONTENT);

  // Its Contact Support button closes this dialog, so the code is asked for as soon as the button shows.
  useEffect(() => {
    if (open) preloadContactSupport();
  }, [open]);

  const handleModalClose = () => {
    triggerLoader(false);
    toggleOpen(false);
    setTimeout(() => setContent(DEFAULT_CONTENT), 500);
  };

  const handleModalOpen = () => {
    toggleOpen(true);
  };

  const trackDemoDayAccess = (userInfo: IUserInfo | null) => {
    if (userInfo?.email) {
      onAccessDeniedUserNotWhitelistedModalShown({ userEmail: userInfo.email });

      const event: TrackEventDto = {
        name: DEMO_DAY_ANALYTICS.ON_ACCESS_DENIED_USER_NOT_WHITELISTED_MODAL_SHOWN,
        distinctId: userInfo.email,
        properties: {
          userId: userInfo.uid,
          userEmail: userInfo.email,
          userName: userInfo.name,
          path: '/demoday',
          timestamp: new Date().toISOString(),
          reason: 'user_not_whitelisted',
        },
      };
      reportAnalytics.mutate(event);
    } else {
      onAccessDeniedModalShown();

      const event: TrackEventDto = {
        name: DEMO_DAY_ANALYTICS.ON_ACCESS_DENIED_MODAL_SHOWN,
        distinctId: 'anonymous',
        properties: {
          path: '/demoday',
          timestamp: new Date().toISOString(),
          reason: 'no_user_access',
        },
      };
      reportAnalytics.mutate(event);
    }
  };

  useEffect(() => {
    function handleInvalidEmail(payload: InvalidEmailPayload) {
      const { code: errorType, email } = readInvalidEmailPayload(payload);

      // The sign-in page of a partner app offers its own short sign-up in place (LAB-3563).
      if (errorType === 'email_not_found' && partnerSignUp.offer(email)) {
        triggerLoader(false);
        analytics.onInvalidUserModalShown({ reason: errorType });
        return;
      }
      const isDemoDayDenied =
        errorType === 'no_demo_day_access' ||
        (isDemoDayScopePage(pathname) &&
          ['REGISTRATION_OPEN', 'ACTIVE'].includes(demoDayState?.status) &&
          ['rejected_access_level', 'email_not_found'].includes(errorType));

      if (errorType) {
        router.refresh();

        if (isDemoDayDenied) {
          const userInfo: IUserInfo = getParsedValue(Cookies.get('userInfo'));
          const demoDaySlug = demoDayState?.slugURL || params.demoDayId;

          const demoDayTitle = demoDayState?.title || 'Demo Day';
          const description = !userInfo
            ? `Your email isn't on our Protocol Labs ${demoDayTitle} invite list yet. Apply below to create an account and request access. If you believe this is an error, our support team can help.`
            : `You have an account with us, but you're not registered for ${demoDayTitle} yet. Each demo day requires a separate application. Apply below or contact our support team if you believe this is an error.`;

          setContent({
            title: 'Access Denied',
            description,
            reason: 'access_denied',
            submit: {
              label: 'Apply',
              onClick: () => {
                handleModalClose();
                router.push(demoDaySlug ? `/demoday/${demoDaySlug}?dialog=applyToDemoday` : '/demoday');
              },
            },
            footer: (
              <div style={{ textAlign: 'center' }}>
                <Button
                  style="link"
                  onClick={() => {
                    handleModalClose();
                    openModal({ reason: 'demo_day_access_denied' });
                  }}
                >
                  Contact Support
                </Button>
              </div>
            ),
          });

          trackDemoDayAccess(userInfo);
        } else if (errorType === 'email_not_found') {
          setContent({
            title: "This email isn't in the directory yet",
            description: <EmailNotFoundDescription email={email} />,
            reason: 'email_not_found',
            closeButton: true,
            onDismiss: () => {
              stripApplySignInParamFromUrl();
              handleModalClose();
            },
            submit: {
              label: 'Sign up',
              onClick: () => {
                analytics.onSignUpBtnClicked();
                analytics.onInvalidUserSignUpClicked({ reason: 'email_not_found' });
                handleModalClose();
                const currentPath = window.location.pathname + window.location.search;
                const returnTo = encodeURIComponent(currentPath);
                router.push(`${PAGE_ROUTES.SIGNUP}?returnTo=${returnTo}`);
              },
            },
            footer: (
              <div style={{ textAlign: 'center' }}>
                <Button
                  style="link"
                  onClick={() => {
                    analytics.onInvalidUserTryAnotherEmailClicked({ reason: 'email_not_found' });
                    handleModalClose();
                    // The same door as Sign in: a fresh sign-in state, then the sign-in dialog opens again.
                    goToLogin();
                  }}
                >
                  Try another email
                </Button>
              </div>
            ),
          });
        } else if (ERROR_CONTENT[errorType]) {
          setContent(ERROR_CONTENT[errorType]);
        }
      }

      analytics.onInvalidUserModalShown({ reason: isDemoDayDenied ? 'access_denied' : errorType });
      handleModalOpen();
    }

    const unsubscribe = authEvents.on('auth:invalid-email', handleInvalidEmail);
    return unsubscribe;
  }, [
    pathname,
    onAccessDeniedModalShown,
    onAccessDeniedUserNotWhitelistedModalShown,
    reportAnalytics,
    router,
    demoDayState,
    params.demoDayId,
    handleModalClose,
    handleModalOpen,
    openModal,
    trackDemoDayAccess,
    analytics,
    goToLogin,
  ]);

  return (
    <ModalBase
      className={s.root}
      title={content.title}
      titleIcon={<WarningCircleIcon />}
      description={content.description}
      onClose={content.closeButton ? (content.onDismiss ?? handleModalClose) : undefined}
      cancel={content.closeButton ? undefined : { onClick: content.onCancel ?? handleModalClose }}
      submit={
        content.submit
          ? content.submit
          : {
              label: 'Contact Support',
              onClick: () => {
                handleModalClose();
                openModal({ reason: content.reason, onCancel: content.onCancel });
              },
            }
      }
      open={open}
      footer={content.footer}
    />
  );
}

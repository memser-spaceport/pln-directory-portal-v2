'use client';

import dynamic from 'next/dynamic';
import { preloadLabosAgentPanelForMember } from '@/components/core/labos-agent/LabosAgentRoot/labosAgentPanelLoader';

export const Loader = dynamic(() => import('../components/core/Loader'), { ssr: false });
export const AuthBox = dynamic(() => import('@/components/core/login/components/AuthBox').then((m) => m.AuthBox), {
  ssr: false,
});
export const ToastContainer = dynamic(() => import('@/components/core/ToastContainer'), { ssr: false });
export const BroadCastChannel = dynamic(
  () => import('@/components/core/login/components/BroadcastChannel').then((m) => m.BroadcastChannel),
  { ssr: false },
);
export const MemberRegisterDialog = dynamic(() => import('@/components/core/register/member-register-dialog'), {
  ssr: false,
});
export const CookieChecker = dynamic(
  () => import('@/components/core/login/components/CookieChecker').then((m) => m.CookieChecker),
  { ssr: false },
);
export const PostHogPageview = dynamic(() => import('@/providers/analytics-provider').then((d) => d.PostHogPageview), {
  ssr: false,
});
export const RatingContainer = dynamic(() => import('@/components/core/office-hours-rating/rating-container'), {
  ssr: false,
});
// LAB-2879: the LabOS-wide feedback button and drawer. Client-only: it reads the window for screenshots and drafts.
export const GlobalFeedback = dynamic(() => import('@/components/core/GlobalFeedback').then((m) => m.GlobalFeedback), {
  ssr: false,
});
// LAB-3298: the LabOS agent panel. Client-only: it reads localStorage for the gate and the mock switch.
// LAB-3589: for a member, the panel's own chunk is requested together with the root's, not after it mounts.
export const LabosAgentRoot = dynamic(
  () => {
    preloadLabosAgentPanelForMember();
    return import('@/components/core/labos-agent/LabosAgentRoot/LabosAgentRoot').then((m) => m.LabosAgentRoot);
  },
  { ssr: false },
);
// LAB-3729: the Candidates launch modal. This is only its gate; the modal is a separate chunk, fetched when it will show.
export const CandidatesAnnouncement = dynamic(
  () =>
    import('@/components/page/jobs/CandidatesAnnouncement/CandidatesAnnouncement').then(
      (m) => m.CandidatesAnnouncement,
    ),
  { ssr: false },
);
// TODO(deprecated): the Botpress webchat is replaced by the activity chat. Remove this and components/core/botpress.
// export const BotpressWebchat = dynamic(
//   () => import('@/components/core/botpress/BotpressWebchat').then((m) => m.BotpressWebchat),
//   { ssr: false },
// );

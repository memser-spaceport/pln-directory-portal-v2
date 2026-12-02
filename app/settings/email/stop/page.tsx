import { ActivationEmailsStop } from '@/components/page/email-preferences/components/ActivationEmailsStop';

export const dynamic = 'force-dynamic';

/**
 * "Stop these emails" in an activation email lands here (LAB-3506). Public on
 * purpose: `/settings/*` is not gated by proxy.ts, and unlike its parent
 * `/settings/email` this page does not redirect signed-out visitors.
 */
export default function ActivationEmailsStopPage() {
  return <ActivationEmailsStop />;
}

'use client';

import { ReactNode } from 'react';
import Link from 'next/link';

import { useCurrentUserStore } from '@/services/auth/store';
import { usePlaaAccess } from '@/services/rbac/hooks/usePlaaAccess';

import { PlaaNoAccessCard } from '../plaa-no-access-card';
import { ProfileOnboardingCard } from './profile-onboarding-card';
import profileStyles from './profile.module.css';

interface PlaaProfileAccessGuardProps {
  readonly children: ReactNode;
}

/**
 * The Profile page carries a member's own balance and contribution history, so
 * it's restricted to PLAA members. A PLAA guest gets the onboarding card
 * instead. Fails closed: a failed permission lookup denies rather than renders.
 *
 * This gates page visibility, not the data — the underlying endpoints are
 * authenticated and /me-scoped but don't check `plaa.member` server-side.
 */
export function PlaaProfileAccessGuard({ children }: PlaaProfileAccessGuardProps) {
  const { currentUser, isHydrated } = useCurrentUserStore();
  const { canView, canBrowse, isLoading, isError } = usePlaaAccess();

  // Rendering the refusal mid-fetch would flash a false negative at a member
  // who does have access.
  if (isLoading) {
    return null;
  }

  // A guest hasn't been denied, they just haven't identified themselves. Fall
  // through to the page's own onboarding card, which carries the login link —
  // the refusal below is a dead end with no way to sign in.
  if (isHydrated && !currentUser) {
    return <>{children}</>;
  }

  if (canBrowse && !canView) {
    return (
      <ProfileOnboardingCard
        action={
          <Link href="/alignment-asset/overview#overview-steps" className={profileStyles.notOnboardedBtn}>
            Get started
          </Link>
        }
      />
    );
  }

  if (isError || !canView) {
    return (
      <PlaaNoAccessCard title="You don't have access to this page">
        The Alignment Asset profile is available to PLAA members. If you think you should have access, contact the
        Alignment Asset team.
      </PlaaNoAccessCard>
    );
  }

  return <>{children}</>;
}

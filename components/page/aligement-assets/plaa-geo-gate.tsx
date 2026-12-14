'use client';

import { ReactNode } from 'react';

import { SUPPORT_EMAIL } from '@/constants/plaa';
import { usePlaaAccess } from '@/services/rbac/hooks/usePlaaAccess';

import styles from './profile/plaa-profile-access-guard.module.css';

interface PlaaGeoGateProps {
  readonly isLoggedIn?: boolean;
  readonly children: ReactNode;
}

export function PlaaGeoGate({ isLoggedIn, children }: PlaaGeoGateProps) {
  const { canBrowse, isLoading, isError } = usePlaaAccess();

  if (!isLoggedIn) {
    return <>{children}</>;
  }
  if (isLoading) {
    return null;
  }
  if (isError) {
    return (
      <div className={styles.noAccess}>
        <h2 className={styles.title}>We could not check your PLAA access</h2>
        <p className={styles.body}>
          Please reload the page. If this keeps happening, contact the Alignment Asset team.
        </p>
      </div>
    );
  }
  if (!canBrowse) {
    return (
      <div className={styles.noAccess}>
        <h2 className={styles.title}>PLAA is currently not available for your account.</h2>
        <p className={styles.body}>
          For more details, please contact <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

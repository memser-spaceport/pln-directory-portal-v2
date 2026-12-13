'use client';

import { ReactNode } from 'react';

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
        <h2 className={styles.title}>PLAA is not available in your location</h2>
        <p className={styles.body}>
          PLAA is only available to LabOS members in the US, Germany, Switzerland and Portugal. Your access is based on
          the location in your LabOS profile.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

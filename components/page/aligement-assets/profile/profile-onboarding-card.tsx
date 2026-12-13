import { ReactNode } from 'react';
import Image from 'next/image';

import styles from './profile.module.css';

interface ProfileOnboardingCardProps {
  readonly action: ReactNode;
}

export function ProfileOnboardingCard({ action }: ProfileOnboardingCardProps) {
  return (
    <div className={styles.notOnboarded}>
      <div className={styles.notOnboardedCard}>
        <span className={styles.notOnboardedIcon}>
          <Image src="/icons/profile-blue.svg" alt="" width={28} height={28} />
        </span>
        <h1 className={styles.notOnboardedTitle}>Your profile starts here</h1>
        <p className={styles.notOnboardedDesc}>
          Onboard to the Alignment Asset to build your member profile, contribute to the network, and start collecting
          recognition for your work.
        </p>
        {action}
      </div>
    </div>
  );
}

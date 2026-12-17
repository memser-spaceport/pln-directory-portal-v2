import { ReactNode } from 'react';

import styles from './plaa-no-access-card.module.css';

interface PlaaNoAccessCardProps {
  readonly title: string;
  readonly children: ReactNode;
}

export function PlaaNoAccessCard({ title, children }: PlaaNoAccessCardProps) {
  return (
    <div className={styles.noAccess}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.body}>{children}</p>
    </div>
  );
}

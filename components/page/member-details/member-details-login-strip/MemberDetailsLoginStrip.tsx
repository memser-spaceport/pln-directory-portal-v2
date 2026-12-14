'use client';
import { IMember } from '@/types/members.types';
import { TOAST_MESSAGES } from '@/utils/constants';
import { useRouter } from 'next/navigation';
import { useCurrentUserStore } from '@/services/auth/store';
import { toast } from '@/components/core/ToastContainer';
import { useAuthAnalytics } from '@/analytics/auth.analytics';
import { useLoginRedirect } from '@/components/core/login/utils';
import { clsx } from 'clsx';

import s from './MemberDetailsLoginStrip.module.scss';

interface IMemberProfileLoginStrip {
  member: IMember;
  variant?: 'primary' | 'secondary';
}

export const MemberProfileLoginStrip = ({ member, variant = 'primary' }: IMemberProfileLoginStrip) => {
  const router = useRouter();
  const authAnalytics = useAuthAnalytics();
  const goToLogin = useLoginRedirect();

  const onLoginClickHandler = () => {
    const userInfo = useCurrentUserStore.getState().currentUser;
    if (userInfo) {
      toast.info(TOAST_MESSAGES.LOGGED_IN_MSG);
      router.refresh();
    } else {
      authAnalytics.onLoginBtnClicked();
      goToLogin();
    }
  };

  return (
    <>
      <div
        className={clsx(s.root, {
          [s.secondary]: variant === 'secondary',
        })}
      >
        <div className={s.content}>
          <span className={s.loginIcon}>
            <img loading="lazy" alt="lock" src={variant === 'secondary' ? '/icons/lock.svg' : '/icons/lock-blue.svg'} />
          </span>
          {/* One short line: signed out, this is the page's only login prompt, on every member page (LAB-3609). */}
          <p>
            <span className={s.loginButton} onClick={onLoginClickHandler}>
              Login
            </span>
            &nbsp;to see <span className={s.descName}>{member?.name.concat("'s")}</span> full profile.
          </p>
        </div>
      </div>
    </>
  );
};

export default MemberProfileLoginStrip;

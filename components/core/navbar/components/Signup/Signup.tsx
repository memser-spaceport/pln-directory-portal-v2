import React, { useCallback, useEffect, useState } from 'react';
import { useAuthAnalytics } from '@/analytics/auth.analytics';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import s from './Signup.module.scss';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from '@/components/core/ToastContainer';
import { DID_NOT_LOAD_MESSAGE, onDemand } from '@/utils/onDemand';

// Only `?dialog=signup` opens it here; the button goes to /sign-up (LAB-3835).
const wizard = onDemand(() => import('@/components/page/sign-up/components/SignupWizard').then((m) => m.SignupWizard));

const fade = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

export const Signup = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const analytics = useAuthAnalytics();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const wizardReady = wizard.useReady(open, () => {
    setOpen(false);
    toast.error(DID_NOT_LOAD_MESSAGE);
  });

  const handleSignUpClick = () => {
    analytics.onSignUpBtnClicked();
    // Preserve current page URL as returnTo parameter
    const currentPath = window.location.pathname + window.location.search;
    const returnTo = encodeURIComponent(currentPath);
    router.replace(`/sign-up?returnTo=${returnTo}`);
  };

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (searchParams.get('dialog') === 'signup' && !open) {
      setOpen(true);
      const params = new URLSearchParams(searchParams.toString());

      params.delete('dialog');

      router.replace(`?${params.toString()}`);
    }
  }, [open, router, searchParams]);

  return (
    <>
      <button className={s.root} onClick={handleSignUpClick}>
        Sign up
      </button>
      <AnimatePresence>
        {open && wizardReady && (
          <motion.div
            className="modal"
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            exit="exit"
            variants={fade}
            transition={{ duration: reduceMotion ? 0 : 0.5 }}
            style={{ zIndex: 10, position: 'absolute' }}
          >
            <wizard.Component onClose={handleClose} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

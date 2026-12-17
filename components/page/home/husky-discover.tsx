'use client';

import { useHuskyAnalytics } from '@/analytics/husky.analytics';
import PageLoader from '@/components/core/page-loader';
import {} from '@/services/husky.service';
import { useRouter, useSearchParams } from 'next/navigation';
import cookies from 'js-cookie';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/components/core/ToastContainer';
import { getHuskyResponseBySlug, incrementHuskyViewCount } from '@/services/discovery.service';
import { PAGE_ROUTES, TOAST_MESSAGES } from '@/utils/constants';
import { loadHuskyAi, type HuskyAiComponent } from './load-husky-ai';

let huskyRecorded = false;

function HuskyDiscover(props: any) {
  const isLoggedIn = props.isLoggedIn;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const modalCode = searchParams.get('showmodal');
  const huskyShareId = searchParams.get('discoverid');
  const [slugId, setSlugId] = useState(huskyShareId ?? '');
  const [initialChats, setInitialChats] = useState<any[]>([]);
  const [isLoading, setLoadingStatus] = useState(false);
  // LAB-3589: the Husky chat code, fetched only when an answer is about to show.
  const [HuskyAi, setHuskyAi] = useState<HuskyAiComponent | null>(null);
  const { trackSharedBlog } = useHuskyAnalytics();

  const onDialogClose = () => {
    dialogRef.current?.close();
    setInitialChats([]);
    if (modalCode === 'husky') {
      // replace (not push) so Back doesn't return to the modal URL and replay the flow
      router.replace(PAGE_ROUTES.HOME);
    }
  };
  const increaseViewAndShow = (data: any) => {
    incrementHuskyViewCount(data.slug)
      .then(() => {
        if (data && dialogRef.current) {
          setSlugId(data.slug);
        }
      })
      .catch((e) => console.error(e))
      .finally(() => {});
  };

  const getUserInfoFromCookie = () => {
    const rawUserInfo = cookies.get('userInfo');
    if (rawUserInfo) {
      const parsedUserInfo = JSON.parse(rawUserInfo);
      return parsedUserInfo;
    }

    return null;
  };

  useEffect(() => {
    function dialogHandler(e: any) {
      if (dialogRef.current) {
        // LAB-3589: open once the Husky code is in, as the shared link does.
        loadHuskyAi()
          .then((component) => {
            if (!dialogRef.current) return;
            setHuskyAi(() => component);
            increaseViewAndShow(e?.detail);
            setInitialChats([e?.detail]);
            dialogRef.current.showModal();
            trackSharedBlog(e?.detail?.slug, 'discover', e?.detail?.question);
          })
          .catch((error) => console.error(error));
      }
    }
    document.addEventListener('open-husky-discover', dialogHandler);
    return function () {
      document.removeEventListener('open-husky-discover', dialogHandler);
    };
  }, []);

  useEffect(() => {
    if (modalCode === 'husky' && !huskyShareId) {
      // malformed share URL — nothing to open, just clean it up
      router.replace(PAGE_ROUTES.HOME);
      return;
    }
    if (modalCode === 'husky' && huskyShareId && huskyShareId === slugId) {
      setLoadingStatus(true);
      // LAB-3589: fetch the Husky code alongside the answer; the dialog opens once both are in.
      const huskyAi = loadHuskyAi();
      huskyAi.catch(() => undefined); // a failure is handled below, if the answer arrives
      getHuskyResponseBySlug(huskyShareId, true)
        .then(async (result) => {
          if (result.data) {
            const component = await huskyAi;
            setHuskyAi(() => component);
            setInitialChats([result.data]);
            if (!huskyRecorded) {
              trackSharedBlog(huskyShareId, 'shareurl', result.data?.question);
            }
            huskyRecorded = true;
            dialogRef.current?.showModal();
          } else if (result.status === 404) {
            toast.error(TOAST_MESSAGES.HUSKY_SHARED_LINK_EXPIRED, { toastId: 'husky-discover' });
            // strip the dead params so refresh/Back doesn't replay the error
            router.replace(PAGE_ROUTES.HOME);
          } else {
            console.error(`Failed to load shared husky post ${huskyShareId} (status ${result.status})`);
            toast.error(TOAST_MESSAGES.HUSKY_SHARED_LINK_FAILED, { toastId: 'husky-discover' });
          }
        })
        .catch((e) => {
          console.error(e);
          toast.error(TOAST_MESSAGES.HUSKY_SHARED_LINK_FAILED, { toastId: 'husky-discover' });
        })
        .finally(() => setLoadingStatus(false));
    }
  }, [modalCode, huskyShareId]);

  return (
    <>
      <dialog onClose={onDialogClose} ref={dialogRef} className="hd">
        <div className="hd__head">
          <img className="hd__head__logo" src="/images/husky-logo.svg" />
          <img onClick={onDialogClose} className="hd__head__close" src="/icons/close.svg" />
        </div>
        <div className="hd__content">
          {initialChats.length > 0 && HuskyAi && (
            <HuskyAi
              blogId={slugId}
              isLoggedIn={isLoggedIn}
              initialChats={initialChats}
              mode="blog"
              onClose={onDialogClose}
            />
          )}
        </div>
      </dialog>
      {isLoading && <PageLoader />}
      <style jsx>
        {`
          .hd {
            background: white;
            border-radius: 8px;
            border: none;
            height: calc(100svh - 48px);
            max-height: 1000px;
            width: calc(100vw - 48px);
            margin: auto;
            overflow: hidden;
          }
          .hd__head {
            width: 100%;
            height: 42px;

            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 16px;
          }
          .hd__head__logo {
            height: 24px;
          }
          .hd__head__close {
            cursor: pointer;
          }
          .hd__content {
            width: 100%;
            height: calc(100% - 42px);
          }
          @media (min-width: 1024px) {
            .hd {
              width: 1000px;
            }
          }
        `}
      </style>
    </>
  );
}

export default HuskyDiscover;

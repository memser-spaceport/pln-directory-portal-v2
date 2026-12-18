import { useRouter } from 'next/navigation';

import { requestListUrl } from '@/services/filters/listUrlRequest';

const useUpdateQueryParams = () => {
  const router = useRouter();

  const updateQueryParams = (key: string, value: string, searchParams: any) => {
    const current = new URLSearchParams(Object.entries(searchParams));
    if (!value) {
      current.delete(key);
    } else {
      current.set(key, value);
    }

    const search = current.toString();
    const query = search ? `?${search}` : '';
    router.push(`${window.location.pathname}${query}`);
    // The server renders the list for this URL now (Projects dims its old results until it arrives, LAB-3653).
    requestListUrl(window.location.pathname, search);
  };

  return { updateQueryParams };
};

export default useUpdateQueryParams;

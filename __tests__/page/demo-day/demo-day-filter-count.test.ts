import { renderHook } from '@testing-library/react';

import { useGetMembersFilterCount } from '@/components/page/members/hooks/useGetMembersFilterCount';
import { useFilterStore } from '@/services/members/store';

const countOf = (search: string) => {
  useFilterStore.setState({ params: new URLSearchParams(search) });
  return renderHook(() => useGetMembersFilterCount()).result.current;
};

describe('the filter count on a demo day', () => {
  it('counts each demo day filter once', () => {
    expect(countOf('search=ai&industry=a%7Cb&stage=seed&program=p&activity=liked')).toBe(5);
  });

  it('LAB-3838: does not count the other params of a link', () => {
    expect(countOf('utm_source=x&utm_medium=y&dialog=applyToDemoday')).toBe(0);
  });
});

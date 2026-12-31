import { renderHook } from '@testing-library/react';

const mockMember = jest.fn();
jest.mock('@/services/members/hooks/useMember', () => ({ useMember: () => mockMember() }));
const mockExperience = jest.fn((): object => ({ data: [], isSuccess: true }));
jest.mock('@/services/members/hooks/useMemberExperience', () => ({ useMemberExperience: () => mockExperience() }));

import { useJobBoardViewer } from '@/components/page/jobs/hooks/useJobBoardViewer';
import type { IUserInfo } from '@/types/shared.types';

const ASPIRANT = {
  name: 'Ada Example',
  role: 'Protocol Engineer',
  imageUrl: 'https://files.test/ada.png',
  jobSearchStatus: 'actively-looking',
  rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
};

const candidate = (memberInfo: object | undefined, userInfo: object = {}) => {
  mockMember.mockReturnValue({ data: memberInfo && { memberInfo }, isSuccess: !!memberInfo, isError: false });
  return renderHook(() =>
    useJobBoardViewer({ isLoggedIn: true, userInfo: { uid: 'm1', ...userInfo } as IUserInfo, enabled: true }),
  ).result.current.candidate;
};

/** LAB-3747: the banner and the modal say "teams see you on Candidates", so they need the member that page lists. */
describe('the row on the Candidates page', () => {
  it('is there for a listed Job Aspirant', () => {
    expect(candidate(ASPIRANT)).toEqual({
      name: 'Ada Example',
      role: 'Protocol Engineer',
      imageUrl: 'https://files.test/ada.png',
    });
  });

  it('takes the role on the main team first, and copes with neither a role nor a photo', () => {
    expect(candidate({ ...ASPIRANT, mainTeam: { role: ' Lead ' } })?.role).toBe('Lead');
    expect(candidate({ ...ASPIRANT, role: null, imageUrl: undefined })).toMatchObject({ role: '', imageUrl: null });
  });

  it.each([
    ['rejected', { ...ASPIRANT, rbac: { ...ASPIRANT.rbac, status: 'REJECTED' } }],
    ['not looking', { ...ASPIRANT, jobSearchStatus: 'not-looking' }],
    ['a member', { ...ASPIRANT, rbac: { status: 'APPROVED', policies: [] } }],
    ['a job board sign-up without the policy', { ...ASPIRANT, signUpSource: 'job-board', rbac: { policies: [] } }],
  ])('is not there for %s', (_, member) => {
    expect(candidate(member)).toBeNull();
  });

  it('is not taken from the cookie while the record loads', () => {
    expect(candidate(undefined, { rbac: ASPIRANT.rbac })).toBeNull();
  });
});

/** LAB-3835: the banner from the server stays until this, so a half-known member must not replace it. */
it('is settled only when the experience of a Job Aspirant is known too', () => {
  const settled = (memberInfo: object | undefined) => {
    mockMember.mockReturnValue({ data: memberInfo && { memberInfo }, isSuccess: !!memberInfo, isError: false });
    return renderHook(() =>
      useJobBoardViewer({ isLoggedIn: true, userInfo: { uid: 'm1' } as IUserInfo, enabled: true }),
    ).result.current.isSettled;
  };
  expect(settled(undefined)).toBe(false);
  expect(settled(ASPIRANT)).toBe(true);
  mockExperience.mockReturnValue({ data: undefined, isSuccess: false, isError: false });
  expect(settled(ASPIRANT)).toBe(false);
  expect(settled({ ...ASPIRANT, rbac: { status: 'APPROVED', policies: [] } })).toBe(true);
});

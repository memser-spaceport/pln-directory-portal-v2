import Cookies from 'js-cookie';

import { readReferral, referralForSignUp, rememberReferral } from '@/services/members/referral';

describe('sign-up referral cookie', () => {
  beforeEach(() => {
    Cookies.remove('referral');
  });

  it('keeps the latest valid code and link type', () => {
    rememberReferral(' digest-code ', 'digest');
    expect(readReferral()).toEqual({ referralCode: 'digest-code', referralLinkType: 'digest' });
    rememberReferral('job-code', 'job_share');
    expect(readReferral()).toEqual({ referralCode: 'job-code', referralLinkType: 'job_share' });
  });

  it('ignores a code that is not an invite code', () => {
    rememberReferral('has space', 'invite');
    expect(readReferral()).toBeNull();
  });

  it('uses invite on the sign-up URL ahead of a saved code', () => {
    rememberReferral('saved', 'digest');
    expect(referralForSignUp('from-link')).toEqual({ referralCode: 'from-link', referralLinkType: 'invite' });
    expect(referralForSignUp('bad code')).toBeNull();
    expect(referralForSignUp(null)).toEqual({ referralCode: 'saved', referralLinkType: 'digest' });
  });
});

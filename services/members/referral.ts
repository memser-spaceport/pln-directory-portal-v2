import Cookies from 'js-cookie';

/** Same three values the API stores on Member.referralLinkType. */
export const REFERRAL_LINK_TYPES = ['invite', 'digest', 'job_share'] as const;

export type ReferralLinkType = (typeof REFERRAL_LINK_TYPES)[number];

export type SignUpReferral = { referralCode: string; referralLinkType: ReferralLinkType };

const COOKIE = 'referral';
const DAYS = 7;
const CODE = /^[A-Za-z0-9_-]{1,64}$/;

export function rememberReferral(code: string, linkType: ReferralLinkType): void {
  const referralCode = code.trim();
  if (!CODE.test(referralCode)) return;
  Cookies.set(COOKIE, `${linkType}:${referralCode}`, { expires: DAYS });
}

export function readReferral(): SignUpReferral | null {
  const raw = Cookies.get(COOKIE);
  if (!raw) return null;
  const split = raw.indexOf(':');
  if (split < 1) return null;
  const linkType = raw.slice(0, split);
  const referralCode = raw.slice(split + 1);
  if (!REFERRAL_LINK_TYPES.includes(linkType as ReferralLinkType) || !CODE.test(referralCode)) return null;
  return { referralCode, referralLinkType: linkType as ReferralLinkType };
}

/** `/sign-up?invite=` wins over a saved code. A value that is not an invite code is not used. */
export function referralForSignUp(inviteParam: string | null): SignUpReferral | null {
  const invite = inviteParam?.trim();
  if (invite) {
    if (!CODE.test(invite)) return null;
    return { referralCode: invite, referralLinkType: 'invite' };
  }
  return readReferral();
}

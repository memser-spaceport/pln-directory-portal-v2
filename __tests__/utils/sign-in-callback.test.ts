import { partnerCallbackOrigins, signInAppHost, signInCallbackUrl } from '@/utils/sign-in-callback';

const env = process.env;

beforeEach(() => {
  process.env = { ...env, COOKIE_DOMAIN: '.os.pl.xyz', SIGN_IN_PARTNER_ORIGINS: 'https://www.plneuro.xyz' };
});
afterAll(() => {
  process.env = env;
});

describe('signInCallbackUrl', () => {
  it('accepts an https host under COOKIE_DOMAIN', () => {
    expect(signInCallbackUrl('https://ats.os.pl.xyz/api/auth/labos/callback')?.hostname).toBe('ats.os.pl.xyz');
  });

  it('accepts a listed partner origin on any path', () => {
    expect(signInCallbackUrl('https://www.plneuro.xyz/api/auth/labos/callback')?.pathname).toBe(
      '/api/auth/labos/callback',
    );
  });

  it.each([
    ['another host of the partner domain', 'https://plneuro.xyz/callback'],
    ['a subdomain of a partner origin', 'https://evil.www.plneuro.xyz/callback'],
    ['a look-alike host', 'https://www.plneuro.xyz.evil.example/callback'],
    ['http on a partner host', 'http://www.plneuro.xyz/callback'],
    ['another port', 'https://www.plneuro.xyz:8443/callback'],
    ['credentials in the address', 'https://user:pass@www.plneuro.xyz/callback'],
    ['an unlisted host', 'https://example.org/callback'],
    ['http under COOKIE_DOMAIN', 'http://ats.os.pl.xyz/callback'],
    ['a host that only ends like COOKIE_DOMAIN', 'https://evilos.pl.xyz/callback'],
    ['not a URL', 'callback'],
    ['nothing', ''],
  ])('refuses %s', (_name, value) => {
    expect(signInCallbackUrl(value)).toBeNull();
  });

  it('refuses every partner host when the list is empty', () => {
    delete process.env.SIGN_IN_PARTNER_ORIGINS;
    expect(signInCallbackUrl('https://www.plneuro.xyz/callback')).toBeNull();
    expect(signInCallbackUrl('https://ats.os.pl.xyz/callback')).not.toBeNull();
  });

  it('allows http only for localhost as COOKIE_DOMAIN', () => {
    process.env.COOKIE_DOMAIN = 'localhost';
    expect(signInCallbackUrl('http://localhost:3000/callback')).not.toBeNull();
  });
});

describe('partnerCallbackOrigins', () => {
  it('keeps bare https origins and drops everything else', () => {
    process.env.SIGN_IN_PARTNER_ORIGINS =
      ' https://www.plneuro.xyz , https://a.example/ ,http://b.example,https://c.example/path,*.d.example,https://u:p@e.example,';
    expect(partnerCallbackOrigins()).toEqual(['https://www.plneuro.xyz', 'https://a.example']);
  });
});

describe('signInAppHost', () => {
  const backlink = (redirect: string) =>
    `/sign-in/authorize?redirect_uri=${encodeURIComponent(redirect)}&state=${'A'.repeat(30)}`;

  it('names the app an authorize backlink returns to', () => {
    expect(signInAppHost(backlink('https://www.plneuro.xyz/api/auth/labos/callback'))).toBe('www.plneuro.xyz');
  });

  it.each([
    ['a callback that is not allowed', backlink('https://example.org/callback')],
    ['another page', '/members?redirect_uri=https%3A%2F%2Fwww.plneuro.xyz%2Fcallback'],
    ['an absolute address', `https://evil.example${backlink('https://www.plneuro.xyz/callback')}`],
    ['nothing', ''],
  ])('names nothing for %s', (_name, value) => {
    expect(signInAppHost(value)).toBeNull();
  });
});

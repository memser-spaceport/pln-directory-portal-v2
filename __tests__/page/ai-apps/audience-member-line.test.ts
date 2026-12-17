import { teamRoleLine } from '@/components/page/ai-apps/AiAppsPage/components/ManageAccessModal/components/ProductionAudienceSection';

describe('audience member team and role line', () => {
  it('puts team and role on one line', () => {
    expect(teamRoleLine('Protocol Labs', 'Founder')).toBe('Protocol Labs · Founder');
  });

  it('keeps a single value when the other is missing', () => {
    expect(teamRoleLine('Protocol Labs', null)).toBe('Protocol Labs');
    expect(teamRoleLine(null, 'Founder')).toBe('Founder');
    expect(teamRoleLine(null, null)).toBe('');
  });
});

import { activitiesData, canSeeActivity } from '@/components/page/aligement-assets/activities/data';

const inviteUser = activitiesData.activities.find((activity) => activity.id === 'invite-user-to-labos');

describe('Invite a User to LabOS', () => {
  test('is visible to members outside PL Infra', () => {
    expect(inviteUser).toBeDefined();
    expect(canSeeActivity(inviteUser!, false)).toBe(true);
  });

  test('is confirmed from the card rather than submitted', () => {
    expect(inviteUser?.cta).toBe('confirm');
  });

  test('links members to their LabOS invite settings', () => {
    expect(inviteUser?.popupContent.links?.map((link) => link.url)).toContain('/settings/invite');
  });
});

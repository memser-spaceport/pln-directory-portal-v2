import { activitiesData, canSeeActivity } from '@/components/page/aligement-assets/activities/data';

const shareDigest = activitiesData.activities.find((activity) => activity.id === 'share-weekly-digest');

describe('Share the Weekly Digest', () => {
  test('is visible to members outside PL Infra', () => {
    expect(shareDigest).toBeDefined();
    expect(canSeeActivity(shareDigest!, false)).toBe(true);
  });

  test('is a recurring Brand card worth 50 points', () => {
    expect(shareDigest?.category).toBe('Brand');
    expect(shareDigest?.frequency).toBe('Recurring');
    expect(shareDigest?.points).toBe('50');
  });

  test('is confirmed from the card rather than submitted', () => {
    expect(shareDigest?.cta).toBe('confirm');
  });
});

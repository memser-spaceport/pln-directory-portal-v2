import { activitiesData, canSeeActivity } from '@/components/page/aligement-assets/activities/data';

const productTesting = activitiesData.activities.find(
  (activity) => activity.id === 'provide-product-testing-feedback',
)!;

describe('Provide Product Testing + Feedback', () => {
  test('is visible to members outside PL Infra', () => {
    expect(canSeeActivity(productTesting, false)).toBe(true);
  });

  test('lists Impulse AI through January 31, 2027, and no longer lists Max', () => {
    const overview = productTesting.popupContent.overview ?? '';
    expect(overview).toMatch(/\[\*\*Impulse AI\*\*\]\(https:\/\/www\.impulselabs\.ai\/\)/);
    expect(overview).toContain('January 31, 2027');
    expect(overview).not.toMatch(/\bMax\b/);
  });
});

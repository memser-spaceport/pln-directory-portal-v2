import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.unmock('next/image');
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/analytics/unified-search.analytics', () => ({
  useUnifiedSearchAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));

import { SearchResultsItem } from '@/components/core/application-search/components/SearchResultsSection/components/SearchResultsItem';

const LUMA_COVER = 'https://images.lumacdn.com/event-covers/tv/41acda1b.png';
const S3_LOGO = 'https://pl-directory-images-prod.s3.us-west-1.amazonaws.com/logo.webp';

const row = (fields: Record<string, unknown>) =>
  render(
    <ul>
      <SearchResultsItem item={{ uid: 'x-1', name: 'Result', matches: [], ...fields } as any} />
    </ul>,
  );

describe('header search result image', () => {
  it('loads an event cover from its own host, not through the image optimizer', () => {
    row({ index: 'events', image: LUMA_COVER });

    expect(screen.getByAltText('Result')).toHaveAttribute('src', LUMA_COVER);
  });

  it('keeps the image optimizer for a team logo', () => {
    row({ index: 'teams', image: S3_LOGO });

    expect(screen.getByAltText('Result').getAttribute('src')).toMatch(/^\/_next\/image\?url=/);
  });
});

import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import { ContentPanelSkeletonLoader, FiltersPanelSkeletonLoader } from '@/components/core/dashboard-pages-layout';
import { CardsLoader } from '@/components/core/loaders/CardsLoader';
import { ListLoader } from '@/components/core/loaders/ListLoader';

// LAB-3658: Members, Teams and Projects moved to their own page skeletons. The generic loaders stay as they were for
// Deals, Founders, Investors and Jobs: their markup and their styles are pinned here (a change must be meant, and
// must update these values).

const sha = (text: string) => crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);
const markup = (ui: ReactElement) => sha(render(ui).container.innerHTML);
const source = (file: string) => sha(fs.readFileSync(path.resolve(__dirname, '../../..', file), 'utf8'));

describe('generic loaders (LAB-3658: unchanged for Deals, Founders, Investors and Jobs)', () => {
  it('render the same markup', () => {
    expect({
      cards: markup(<CardsLoader />),
      list: markup(<ListLoader />),
      content: markup(<ContentPanelSkeletonLoader />),
      contentNoHeader: markup(<ContentPanelSkeletonLoader withHeader={false} />),
      filters: markup(<FiltersPanelSkeletonLoader />),
    }).toEqual({
      cards: '41e2487c9f1c',
      list: '7a0f80f40a42',
      content: 'bced9c63643a',
      contentNoHeader: '1cca336693c8',
      filters: '2cf35f58a9f1',
    });
  });

  it('keep the same styles', () => {
    expect({
      cards: source('components/core/loaders/CardsLoader/CardsLoader.module.scss'),
      list: source('components/core/loaders/ListLoader/ListLoader.module.scss'),
      content: source('components/core/dashboard-pages-layout/ContentPanelSkeletonLoader.module.css'),
      filters: source('components/core/dashboard-pages-layout/FiltersPanelSkeletonLoader.module.css'),
    }).toEqual({ cards: '9f90f8ad95f1', list: '9c9ff0c866b6', content: 'ebee022d41cb', filters: '18d5eb91146a' });
  });
});

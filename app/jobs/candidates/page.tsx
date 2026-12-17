import { Suspense } from 'react';

import { CandidatePoolPage } from '@/components/page/jobs/CandidatePool/CandidatePoolPage';

export default function JobCandidatesPage() {
  return (
    <Suspense>
      <CandidatePoolPage />
    </Suspense>
  );
}

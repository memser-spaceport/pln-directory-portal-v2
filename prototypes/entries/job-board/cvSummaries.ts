/**
 * **AI summaries of candidates' CVs** (2026-12-21). Mocked: in production a model writes one when the CV is
 * uploaded and the summary is stored with it, so opening a person never waits on it.
 *
 * Rules the mocks follow, and the model would too (LAB-3740; 2026-12-21 standup, Anuj: "key skills and
 * experience", not achievements, not what they're looking for, which the row already says):
 *  - Only what the source says. No seniority guesses, no fit verdicts, no score (design-thinking lesson 26).
 *  - `brief`: one sentence for the Candidates row. Their kind of work and their key skills, the first
 *    thing a lead scans for. No years (the row prints them), no awards, no star counts.
 *  - Three points for the profile and the CV viewer: the experience (where, on what, at what scale), the
 *    skills it shows, and the domain or side work that matters for a network team.
 *  - Source: the CV. With no CV, the profile (bio + experience) instead, marked "From profile" (PROFILE_SUMMARIES).
 *    With neither, nothing: the row shows no summary rather than a guess (R3).
 *
 * `hook` and `questions` feed the agent: what a lead could ask this person on a first call, from the same CV.
 */

/** `hook` finishes the agent draft's "I saw on your CV that you …". */
export type CvSummary = { brief: string; hook: string; points: string[]; questions: string[] };

/** What the row and the profile show, CV or profile, with where it came from. */
export type AiSummary = { brief: string; points: string[]; source: 'cv' | 'profile' };

export const CV_SUMMARIES: Record<string, CvSummary> = {
  'pool-lena-hoffmann': {
    brief: 'Backend engineer for payments ledgers in Go. Strongest in distributed systems, gRPC and Kubernetes, with libp2p on the side.',
    hook: 'built a libp2p-based peer sync for offline-first wallets',
    points: [
      'Led the move of N26’s ledger service to an event-sourced design in Go, handling 4M transactions a day.',
      'Strongest in distributed systems: built the internal gRPC service mesh and its Kubernetes operators.',
      'Built a libp2p-based peer sync for offline-first mobile wallets. Master’s thesis on Byzantine fault tolerant consensus.',
    ],
    questions: [
      'What did the event-sourced ledger change for on-call and data fixes?',
      'Why libp2p for the wallet sync, and what would she do differently?',
    ],
  },
  'pool-arjun-mehta': {
    brief: 'Smart contract auditor across lending, bridges and FVM actors. Fuzzing in Foundry, property tests in Rust.',
    hook: 'contributed the gas-accounting fix to the FEVM runtime',
    points: [
      'Fourteen public smart contract audits across lending, bridges and FVM actors.',
      'Found two critical bugs in cross-chain message verification. Writes fuzzing harnesses in Foundry and property tests in Rust.',
      'Contributed the gas-accounting fix to the Filecoin EVM runtime (FEVM) in 2023.',
    ],
    questions: [
      'Walk through one of the two critical cross-chain findings.',
      'What did the FEVM gas-accounting fix involve?',
    ],
  },
  'pool-maria-gonzalez': {
    brief: 'Product designer for developer tools. Design systems, token pipelines and heavy user research.',
    hook: 'owned the design system at Typeform',
    points: [
      'Owned Typeform’s design system: 180 components and a token pipeline to code.',
      'Research-heavy: ran 40+ user interviews a quarter for the developer API product.',
      'Redesigned wallet-connection onboarding in a hackathon project with the IPFS community.',
    ],
    questions: [
      'How did the token pipeline stay in sync with code?',
      'What came out of the wallet onboarding redesign?',
    ],
  },
  'pool-kwame-boateng': {
    brief: 'Developer advocate for messaging APIs. Writes quickstarts and SDK samples in TypeScript, runs workshops.',
    hook: 'wrote the messaging API quickstarts that became the most visited docs section',
    points: [
      'Wrote the quickstart series for the messaging APIs, the most visited docs section in 2023.',
      'Ran 25 in-person workshops for 1,200 developers.',
      'Built a TypeScript SDK sample app that pins user uploads to IPFS through web3.storage.',
    ],
    questions: [
      'How did he measure whether the quickstarts worked?',
      'What did developers get stuck on when pinning to IPFS?',
    ],
  },
  'pool-yuki-tanaka': {
    brief: 'Research engineer in zero-knowledge proofs. Proof aggregation and SNARK verifiers in Rust.',
    hook: 'wrote a Groth16 batch verifier in Rust, 3x faster than the reference',
    points: [
      'Research on proof aggregation for storage proofs; co-authored a paper on SNARK-friendly commitments to sector data.',
      'Wrote a Groth16 batch verifier in Rust, 3x faster than the reference.',
      'Works across cryptography research and systems code: Rust, polynomial commitments, storage proofs.',
    ],
    questions: [
      'Where did the 3x come from in the batch verifier?',
      'Which open problem in proof aggregation is she most interested in?',
    ],
  },
  'pool-tom-reilly': {
    brief: 'Operations manager for rider fleets in 3 cities. Runs incentive and grants programs end to end.',
    hook: 'set up a grants-style incentive program reviewing 400 applications a quarter',
    points: [
      'Runs rider operations for 3 Irish cities and 2,000 riders.',
      'Set up a grants-style incentive program for restaurant partners, reviewing 400 applications a quarter.',
      'Before that, coordinated a national startup grants program.',
    ],
    questions: [
      'How did he decide which of the 400 applications got funded?',
      'What would he change about running a grants program a second time?',
    ],
  },
  'pool-sara-lindqvist': {
    brief: 'Data engineer for event pipelines and dashboards: dbt, BigQuery, Airflow. Indexes Filecoin deal-market data.',
    hook: 'built a Filecoin deal-market dashboard for storage providers',
    points: [
      'Built the listening-events pipeline that feeds 30 dashboards (dbt, BigQuery, Airflow).',
      'Built a Filecoin deal-market dashboard that indexes storage provider retrieval success rates.',
      'Works in SQL, Python and dbt, on both product analytics and on-chain data.',
    ],
    questions: [
      'How does the deal-market dashboard measure retrieval success?',
      'What broke most often in the listening-events pipeline?',
    ],
  },
  'pool-diego-alvarez': {
    brief: 'Frontend engineer in React and Next.js, focused on performance. Maintains wallet-connection hooks.',
    hook: 'maintain a React hooks library for wallet connections',
    points: [
      'Rebuilt checkout in Next.js and made time to interactive 22% faster.',
      'Maintains a React hooks library for wallet connections (WalletConnect, MetaMask).',
    ],
    questions: ['What made checkout slow before the rebuild?', 'Who uses the wallet hooks library?'],
  },
  'pool-jonas-weber': {
    brief: 'Site reliability engineer for bare-metal fleets. Prometheus, Grafana, Terraform and Ansible; ran a Filecoin storage node.',
    hook: 'ran a Filecoin storage provider node for 18 months',
    points: [
      'Runs observability (Prometheus, Grafana, Loki) for 40,000 bare-metal servers.',
      'Automated provisioning with Terraform and Ansible.',
      'Ran a storage provider node on the Filecoin network for 18 months as a side project.',
    ],
    questions: [
      'What did running a storage provider node teach him about the network?',
      'How does he alert on 40,000 machines without drowning in pages?',
    ],
  },
};

export const cvSummaryFor = (candidateId: string): CvSummary | null => CV_SUMMARIES[candidateId] ?? null;

/**
 * No CV, so the summary is written from the profile instead (bio + experience). Marked "From profile" so a
 * lead knows it is thinner than a CV summary. Someone with neither a CV nor a bio gets no entry here.
 */
export const PROFILE_SUMMARIES: Record<string, Omit<AiSummary, 'source'>> = {
  'pool-amira-haddad': {
    brief: 'Community manager for open-source projects. Runs meetups and contributor programs, moderates Discord and forums.',
    points: [
      'Freelance community manager for two open-source projects since 2023.',
      'Runs meetups and contributor onboarding; moderates Discord and the project forum.',
    ],
  },
};

/** The row's and the profile's summary: the CV's when there is one, else the profile's, else none. */
export const aiSummaryFor = (candidateId: string): AiSummary | null => {
  const cv = CV_SUMMARIES[candidateId];
  if (cv) return { brief: cv.brief, points: cv.points, source: 'cv' };
  const profile = PROFILE_SUMMARIES[candidateId];
  return profile ? { ...profile, source: 'profile' } : null;
};

import { z } from 'zod';

import { JOB_SEARCH_STATUS_VALUES } from '@/services/jobs/job-board-viewer';

/**
 * The wire contract for in-app job applications, mirroring
 * `libs/contracts/src/schema/job-application.ts` on the backend.
 *
 * These schemas were written before the API existed and the mock parsed its
 * fixtures through them; now the real responses parse through the same ones.
 * That is the point of having kept them: they are the boundary where a shape
 * that drifts from the contract fails loudly instead of arriving as
 * `undefined` three components later.
 */

export const jobApplicationSchema = z
  .object({
    /** The application's own id — not the job's. */
    uid: z.string().min(1),
    /** The job opening applied to. Named `jobUid` server-side; the board calls
     *  the same identifier a role uid. */
    jobUid: z.string().min(1),
    /** ISO timestamp. */
    appliedAt: z.string().min(1),
  })
  .strict();

/** The viewer's COMPLETE applied list, so cache-absence means not-applied. */
export const jobApplicationListResponseSchema = z
  .object({
    applications: z.array(jobApplicationSchema),
  })
  .strict();

/**
 * The apply body carries the letter and nothing else — the job uid travels in
 * the path (`POST /v1/job-openings/:uid/applications`). Length is enforced
 * server-side too; this keeps the client from spending a round trip to be told.
 */
export const submitJobApplicationInputSchema = z
  .object({
    coverLetter: z.string().trim().min(1).max(2000),
  })
  .strict();

/**
 * Job-board sign-up. Deliberately NOT the participants-request payload — the
 * board has its own endpoint now, and the backend contract says not to use the
 * old one.
 *
 * `team` is optional: omitted means no company affiliation, `{ uid }` picks an
 * existing team, and `isTeamNew` with `{ name }` creates one.
 */
export const jobBoardSignUpInputSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    email: z.string().trim().email(),
    /* The address at the company named in `team` — evidence for that claim, so
       the PL team reviewing the account can see where the person works. Never a
       second identity: `email` above is the one address the account is created
       on.

       This object is `.strict()`, so this key has to exist here before anything
       may send it — without it, `parse()` throws before the request goes out and
       every sign-up fails. The backend's own schema is NOT strict, so the
       reverse gap is silent: it would drop the field rather than reject it. Keep
       the two in step. */
    teamEmail: z.string().trim().email().max(200).optional(),
    /* Where they are with job hunting — the other half of `isProfileComplete`,
       so an account created here comes back from sign-in ready to apply.

       Optional on the wire though the form requires it: this schema describes
       what the endpoint accepts, and the endpoint accepts a sign-up without one
       (it predates the field). Making it required here would mean this client
       could not express a request the server is happy to serve. The form is
       where "always ask" belongs, and `accountSchema` is where it is enforced. */
    jobSearchStatus: z.enum(JOB_SEARCH_STATUS_VALUES).optional(),
    /* Optional on the wire though the form requires LinkedIn and treats role as
       free. Same reason as `jobSearchStatus`: this schema describes what the
       endpoint accepts. The form is where "always ask LinkedIn" belongs. */
    role: z.string().trim().min(1).max(200).optional(),
    linkedinHandler: z.string().trim().min(1).max(200).optional(),
    isTeamNew: z.boolean().optional(),
    team: z
      .object({
        uid: z.string().min(1).optional(),
        name: z.string().min(1).max(200).optional(),
        website: z.string().min(1).max(500).optional(),
      })
      .optional(),
    referralCode: z.string().optional(),
    referralLinkType: z.enum(['invite', 'digest', 'job_share']).optional(),
  })
  .strict();

export const jobBoardSignUpResponseSchema = z.object({ uid: z.string() });

export type JobApplication = z.infer<typeof jobApplicationSchema>;
export type SubmitJobApplicationInput = z.infer<typeof submitJobApplicationInputSchema>;
export type JobBoardSignUpInput = z.infer<typeof jobBoardSignUpInputSchema>;

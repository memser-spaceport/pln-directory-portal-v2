import { z } from 'zod';

/** The Reach out message cap. The form shows the same limit. */
export const CANDIDATE_POOL_MESSAGE_MAX = 1000;

export const CandidatePoolJobSearchStatusSchema = z.enum(['actively-looking', 'open-to-right-role']);

export const CandidatePoolOpenRoleSchema = z.object({
  uid: z.string(),
  title: z.string(),
});
export type CandidatePoolOpenRole = z.infer<typeof CandidatePoolOpenRoleSchema>;

/**
 * A team whose open roles the viewer can filter by. Despite the name, the viewer may not lead it: a founder or
 * recruiting title on the team also counts (LAB-3743). The API keeps the old field name, `leadTeams`.
 */
export const CandidatePoolLeadTeamSchema = z.object({
  uid: z.string(),
  name: z.string(),
  openRoles: z.array(CandidatePoolOpenRoleSchema),
});
export type CandidatePoolLeadTeam = z.infer<typeof CandidatePoolLeadTeamSchema>;

export const CandidatePoolAccessResponseSchema = z.object({
  canAccess: z.boolean(),
  leadTeams: z.array(CandidatePoolLeadTeamSchema),
});
export type CandidatePoolAccessResponse = z.infer<typeof CandidatePoolAccessResponseSchema>;

/** Whether the signed-in member should see the Candidates launch modal (LAB-3729). */
export const CandidatesAnnouncementResponseSchema = z.object({
  show: z.boolean(),
});
export type CandidatesAnnouncementResponse = z.infer<typeof CandidatesAnnouncementResponseSchema>;

/** `points` is empty when the summary was written from the bio (`profile`). */
export const CandidateAiSummarySchema = z.object({
  source: z.enum(['cv', 'profile']),
  brief: z.string().trim().min(1),
  points: z.array(z.string()),
});

export const CandidatePoolItemSchema = z.object({
  uid: z.string(),
  name: z.string(),
  imageUrl: z.string().nullable(),
  title: z.string().nullable(),
  company: z.string().nullable(),
  location: z.string().nullable(),
  country: z.string().nullable(),
  jobSearchStatus: CandidatePoolJobSearchStatusSchema.nullable(),
  skills: z.array(z.string()),
  years: z.number().int().nullable(),
  joinedAt: z.string(),
  hasCv: z.boolean(),
  cvFileName: z.string().nullable(),
  completenessScore: z.number().min(0).max(1),
  searchText: z.string(),
  // LAB-3740. An older backend, or a value we cannot read, means no summary. It must not fail the list.
  aiSummary: CandidateAiSummarySchema.nullish().catch(null),
  // LAB-3783: this viewer can ask the LabOS agent about this person. An older backend means no.
  agentAvailable: z.boolean().optional().catch(false),
  // LAB-3783: the agent has this person's parsed CV. False while it is read, after a failure, and with no CV. An older
  // backend means no, so the agent never says it read a CV that it did not.
  agentReadsCv: z.boolean().optional().catch(false),
});
export type CandidatePoolItem = z.infer<typeof CandidatePoolItemSchema>;

export const CandidatePoolResponseSchema = z.object({
  candidates: z.array(CandidatePoolItemSchema),
  leadTeams: z.array(CandidatePoolLeadTeamSchema),
});
export type CandidatePoolResponse = z.infer<typeof CandidatePoolResponseSchema>;

export const CandidatePoolReachOutResponseSchema = z.object({
  sent: z.literal(true),
});
export type CandidatePoolReachOutResponse = z.infer<typeof CandidatePoolReachOutResponseSchema>;

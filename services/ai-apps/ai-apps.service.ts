import { customFetch } from '@/utils/fetch-wrapper';
import { logTimestampSortValue } from '@/services/ai-apps/ai-apps-logs.utils';

const AI_APPS_API_URL = `${process.env.DIRECTORY_API_URL}/v1/ai-apps`;

/** Keep in sync with the status set the web-api emits (LAB-2101). */
export type AiAppStatus = 'IN_DEVELOPMENT' | 'DRAFT' | 'DEPLOYING' | 'READY' | 'ERROR' | 'DELETING' | 'DELETED';

/**
 * What is actually serving traffic — independent of whether the last deploy
 * succeeded. 'latest' = the current build is live; 'previous' = the last deploy
 * failed and rolled back, but an older revision is still up (the app WORKS;
 * only the creator needs to know their change didn't ship); 'none' = nothing
 * has ever shipped, the app is genuinely unavailable.
 */
export type AiAppServing = 'latest' | 'previous' | 'none';

/** Deploy-outcome detail the web-api will emit alongside `status` (backend contract pending — LAB-2101 family). */
export interface AiAppDeploymentInfo {
  serving: AiAppServing;
  /**
   * Contract-only in v1 — not rendered anywhere; carried for the backend ticket.
   * Server must only populate this for managers; never render it to
   * non-managers even if present.
   */
  failureReason?: string;
  /** Which stream holds the failure. Meaningful only while status === 'ERROR'; consumers gate via deployFailureKind. */
  failureStream?: AiAppLogStream;
}

/**
 * Who may find and open an app. OPEN = every PL Infra member; PRIVATE = the
 * owner, directory admins, and the members on its whitelist. New apps start
 * PRIVATE.
 */
export type AiAppAccessMode = 'OPEN' | 'PRIVATE';

export type AiAppTargetEnvironment = 'prod' | 'preview';

export interface AiAppTargetView {
  environment: AiAppTargetEnvironment;
  status: string;
  url: string | null;
  httpUrl: string | null;
  host: string | null;
  lastDeployedAt?: string | null;
  serving: AiAppServing;
  requiredEnvVars: string[];
  providedEnvVars: string[];
  hasBuild: boolean;
  kitVersion?: string | null;
  agentClient?: string | null;
  failureReason?: string;
  failureStream?: AiAppLogStream;
}

export interface AiApp {
  uid: string;
  memberUid: string;
  appId: string;
  name: string;
  description: string;
  /** Admin-set readable path for `/apps/<path>` (LAB-3238). */
  path?: string | null;
  /** Admin-uploaded icon shown on the tile and under More (LAB-3238). */
  iconUrl?: string | null;
  showInMore?: boolean;
  hideTopNav?: boolean;
  status: AiAppStatus;
  notes: string | null;
  url: string | null;
  httpUrl: string | null;
  host: string | null;
  port: number | null;
  deploymentId: string;
  /** Absent only from pre-contract API versions — absence means "no serving info", not "not serving". */
  deployment?: AiAppDeploymentInfo;
  /**
   * When the app last deployed SUCCESSFULLY (null = never shipped). Unlike
   * updatedAt, failed deploys never move it — so it's the safe key for
   * "the running version changed" (iframe remount, probe generation).
   */
  lastDeployedAt?: string | null;
  /** Env var NAMES the app needs at runtime (draft/secrets flow). */
  requiredEnvVars: string[];
  /** NAMES the member already stored values for (values never leave the backend). */
  providedEnvVars: string[];
  /** Server-computed: requester is the creator, an app admin, or a directory admin. */
  canManage?: boolean;
  /** Server-computed: requester is the creator or a directory admin. Absent means the older API, which still shows delete. */
  canDelete?: boolean;
  /** URL to the stored one-pager file (Markdown or HTML) in S3 (LAB-2101). Null/absent = no one-pager. */
  prd?: string | null;
  /** Slugs from the controlled vocabulary (see `fetchAiAppTags`). Absent on older API versions. */
  tags?: string[];
  /**
   * LabOS Give feedback on the open app. Absent on older API versions — treat
   * as on (`!== false`), matching the server default.
   */
  feedbackEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
  member: {
    uid: string;
    name: string;
    /** Profile photo URL; null when the member has no photo (UI falls back to a generated avatar). */
    image: string | null;
  };
  /** All owners, primary first. Absent on older API versions — use `getAiAppOwners`. */
  owners?: Array<{ uid: string; name: string; image: string | null }>;
  /** All-time Directory iframe loads. Absent on older API versions — treat as 0. */
  viewCount?: number;
  /** Distinct signed-in members who loaded the iframe in the last 7 days. */
  weeklyActiveUsers?: number;
  /** Absent on older API versions — treat as OPEN (every app was open before access control). */
  access?: AiAppAccessMode;
  /**
   * Managers only. False while the app still runs an auth sidecar from before
   * per-app access: a PRIVATE setting hides it in LabOS, but its direct URL
   * stays open to PL Infra members until the next deploy.
   */
  directLinkGateReady?: boolean;
  /**
   * Managers only. Path patterns (e.g. `/api/*`) the deployed app serves to
   * anyone without LabOS sign-in. Absent for non-managers and older API versions.
   */
  publicPaths?: string[];
  /**
   * Managers only. False while the app still runs an auth sidecar that doesn't
   * forward the request path — its public paths take effect after one redeploy.
   */
  publicPathsGateReady?: boolean;
  /** Whether the requester may open the preview target. */
  canViewPreview?: boolean;
  /** Per-environment deploy targets. Absent on older API versions — prod is the app itself. */
  deployments?: { prod: AiAppTargetView; preview: AiAppTargetView | null };
}

export function aiAppTarget(app: AiApp, environment: AiAppTargetEnvironment): AiAppTargetView {
  const fromApi = app.deployments?.[environment];
  if (fromApi) return fromApi;
  if (environment === 'preview') {
    return {
      environment: 'preview',
      status: 'IN_DEVELOPMENT',
      url: null,
      httpUrl: null,
      host: null,
      lastDeployedAt: null,
      serving: 'none',
      requiredEnvVars: [],
      providedEnvVars: [],
      hasBuild: false,
    };
  }
  const shipped =
    app.status === 'DRAFT' || app.status === 'DEPLOYING' || app.status === 'READY' || app.status === 'ERROR';
  return {
    environment: 'prod',
    status: app.status,
    url: app.url,
    httpUrl: app.httpUrl,
    host: app.host,
    lastDeployedAt: app.lastDeployedAt ?? null,
    serving: app.deployment?.serving ?? (shipped ? 'previous' : 'none'),
    requiredEnvVars: app.requiredEnvVars ?? [],
    providedEnvVars: app.providedEnvVars ?? [],
    hasBuild: shipped,
    failureReason: app.notes ?? undefined,
    failureStream: app.deployment?.failureStream,
  };
}

export function aiAppStatusLabel(status: string): string {
  switch (status) {
    case 'READY':
      return 'Live';
    case 'DEPLOYING':
      return 'Deploying';
    case 'DRAFT':
      return 'Draft';
    case 'ERROR':
      return 'Failed';
    default:
      return 'Not deployed';
  }
}

export function isPrivateAiApp(app: Pick<AiApp, 'access'>): boolean {
  return app.access === 'PRIVATE';
}

export type AiAppFailureKind = 'warning' | 'danger' | 'legacy';

/**
 * Single source of truth for deploy-failure severity (like hasPrd for one-pagers):
 * 'warning' = latest deploy failed but a previous revision still serves (amber,
 * managers only); 'danger' = failed and nothing serves (red, dimmed card);
 * 'legacy' = ERROR without usable serving info. The blanket rule lives HERE and
 * only here: any serving value other than 'previous'/'none' (absent field,
 * 'latest', unknown future values) is 'legacy' — treated like today's ERROR.
 */
export function deployFailureKind(app: Pick<AiApp, 'status' | 'deployment'>): AiAppFailureKind | null {
  if (app.status !== 'ERROR') return null;
  switch (app.deployment?.serving) {
    case 'previous':
      return 'warning';
    case 'none':
      return 'danger';
    default:
      return 'legacy';
  }
}

export interface DeployAiAppResult {
  app: AiApp | null;
  error: string | null;
}

/**
 * Member-triggered deploy of a draft app (or redeploy after updating secrets).
 * `secrets` maps env var names to the values entered on the page; the backend
 * forwards them straight to the sandbox runner's secret store (they are never
 * persisted in the directory DB). A 400 (e.g. missing required vars) surfaces
 * its message so the page can show it.
 */
export async function deployAiApp(
  uid: string,
  secrets: Record<string, string>,
  environment: AiAppTargetEnvironment = 'prod',
): Promise<DeployAiAppResult> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/deploy`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(Object.keys(secrets).length ? { secrets } : {}),
        environment,
      }),
    },
    true,
  );

  if (!response) {
    return { app: null, error: 'Deploy failed. Please try again.' };
  }
  if (!response.ok) {
    let message = 'Deploy failed. Please try again.';
    try {
      const body = await response.json();
      if (typeof body?.message === 'string' && body.message) {
        message = body.message;
      }
    } catch {
      // Non-JSON error body — keep the generic message.
    }
    return { app: null, error: message };
  }

  return { app: await response.json(), error: null };
}

export interface AiAppDeployKeySummary {
  uid: string;
  environment: AiAppTargetEnvironment;
  tokenPrefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export async function fetchAiAppDeployKeys(uid: string): Promise<AiAppDeployKeySummary[]> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/deploy-keys`,
    { method: 'GET' },
    true,
  );
  if (!response?.ok) return [];
  const body = await response.json();
  return Array.isArray(body?.keys) ? body.keys : [];
}

export async function createAiAppDeployKey(
  uid: string,
  environment: AiAppTargetEnvironment,
): Promise<{ token: string; tokenPrefix: string; uid: string } | { error: string }> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/deploy-keys`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ environment }),
    },
    true,
  );
  if (!response?.ok) return { error: 'Could not create a deployment key.' };
  return response.json();
}

export async function revokeAiAppDeployKey(uid: string, keyUid: string): Promise<boolean> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/deploy-keys/${encodeURIComponent(keyUid)}/revoke`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    },
    true,
  );
  return !!response?.ok;
}

export async function deleteAiAppTarget(uid: string, environment: AiAppTargetEnvironment): Promise<string | null> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/deployments/${environment}`,
    { method: 'DELETE' },
    true,
  );
  if (!response?.ok) {
    try {
      const body = await response?.json();
      if (typeof body?.message === 'string' && body.message) return body.message;
    } catch {
      // keep the generic message
    }
    return 'Could not tear down this environment.';
  }
  return null;
}

/**
 * Server-side reachability probe of the app's public URL (one attempt per call).
 * The detail page polls this before mounting/remounting the iframe so the user
 * sees our own loading/error state instead of a raw gateway error page. Any
 * failure (network, 404, …) is treated as "not live yet".
 */
export async function checkAiAppLive(uid: string, environment: AiAppTargetEnvironment = 'prod'): Promise<boolean> {
  try {
    const response = await customFetch(
      `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/live?environment=${environment}`,
      { method: 'GET' },
      true,
    );
    if (!response || !response.ok) {
      return false;
    }
    const body = await response.json();
    return body?.live === true;
  } catch {
    return false;
  }
}

export interface AiAppTag {
  slug: string;
  label: string;
  description: string;
}

export interface AiAppTagsVocabulary {
  tags: AiAppTag[];
  maxPerApp: number;
}

/** Controlled tag vocabulary + the per-app cap; public on the API. */
export async function fetchAiAppTags(): Promise<AiAppTagsVocabulary> {
  const response = await fetch(`${AI_APPS_API_URL}/tags`);
  if (!response.ok) {
    throw new Error(`Failed to load AI App tags: ${response.status}`);
  }
  return response.json();
}

export async function fetchAiApps(): Promise<AiApp[]> {
  const response = await customFetch(AI_APPS_API_URL, { method: 'GET' }, true);

  if (!response || !response.ok) {
    return [];
  }

  return response.json();
}

/**
 * An app a directory admin published to a wider group of members (LAB-3200).
 * Those members have no `ai_apps.read`, so this is everything LabOS knows about
 * the app for them: enough for a More menu entry and the embedded frame.
 */
export interface PublishedAiApp {
  uid: string;
  appId: string;
  name: string;
  description: string | null;
  url: string;
  /** Admin-set readable path (LAB-3238): the app opens at `/apps/<path>`; the uid link keeps working. */
  path?: string | null;
  /** Admin-uploaded icon; the More menu shows the star when it is empty. */
  iconUrl?: string | null;
  /** Off = not under More; the member still opens the app by its link. Absent (older API) = on. */
  showInMore?: boolean;
  /** Open full page, without the LabOS top navigation. */
  hideTopNav?: boolean;
}

/** The `/apps/<segment>` a published app opens at: its readable path when it has one. */
export function publishedAiAppSegment(app: Pick<PublishedAiApp, 'uid' | 'path'>): string {
  return app.path || app.uid;
}

/** Whether `segment` (from `/apps/<segment>`) names the app, by its uid or by its path. */
export function isPublishedAiAppSegment(app: Pick<PublishedAiApp, 'uid' | 'path'>, segment: string): boolean {
  return app.uid === segment || (!!app.path && app.path === segment.toLowerCase());
}

/**
 * Live apps published to the requester; empty for most members. Throws on a
 * failed request so a background refetch keeps the last good list instead of
 * dropping an open app — `usePublishedAiApps` reads a failure as "none".
 */
export async function fetchPublishedAiApps(): Promise<PublishedAiApp[]> {
  const response = await customFetch(`${AI_APPS_API_URL}/published`, { method: 'GET' }, true);

  if (!response?.ok) {
    throw new Error(`Failed to load published AI Apps: ${response?.status ?? 'no response'}`);
  }

  const body = await response.json();
  return Array.isArray(body?.apps) ? body.apps : [];
}

/**
 * Record a Directory iframe load for tile signals. Fire-and-forget — a failed
 * POST must not affect the iframe. 204 on success.
 */
export async function recordAiAppView(uid: string): Promise<void> {
  try {
    await customFetch(
      `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/views`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' } },
      true,
    );
  } catch {
    // Tile counts are best-effort; never surface this to the member.
  }
}

/**
 * Why discriminate: the manage menu must treat "you have no access" (fresh,
 * authoritative — hide the menu) differently from "the check didn't go through"
 * (transient — keep the menu, just disabled). A bare null can't express that.
 */
export type AiAppFetchErrorKind = 'forbidden' | 'not-found' | 'network';

export interface FetchAiAppResult {
  app: AiApp | null;
  errorKind: AiAppFetchErrorKind | null;
}

export async function fetchAiApp(uid: string): Promise<FetchAiAppResult> {
  const response = await customFetch(`${AI_APPS_API_URL}/${encodeURIComponent(uid)}`, { method: 'GET' }, true);

  if (!response) {
    return { app: null, errorKind: 'network' };
  }
  if (!response.ok) {
    const errorKind: AiAppFetchErrorKind =
      response.status === 403 ? 'forbidden' : response.status === 404 ? 'not-found' : 'network';
    return { app: null, errorKind };
  }

  return { app: await response.json(), errorKind: null };
}

/** The two log sources the platform produces: the image build (Kaniko) vs the running app pod. */
export type AiAppLogStream = 'build' | 'runtime';

/** One CloudWatch log line, proxied verbatim from the sandbox runner. */
export interface AiAppLogEvent {
  /** Epoch milliseconds per the contract; treated as unparseable-safe by the UI formatter. */
  timestamp: number;
  message: string;
  /**
   * Runner deployment the line came from. A window spans every deployment of
   * the app (a redeploy never hides the previous pods' output), so the modal
   * marks the boundary where consecutive lines change deployment.
   */
  deploymentId?: string;
}

/**
 * One scroll-step of a stream's log. `nextToken` present = more log remains
 * (feeds useInfiniteQuery's getNextPageParam); absent = end of stream.
 */
export interface AiAppLogsPage {
  events: AiAppLogEvent[];
  nextToken?: string;
}

/**
 * Typed failure for a logs page fetch, thrown (not returned) so React Query
 * owns the error state per page — an initial-load failure surfaces on the
 * query, a failed fetchNextPage keeps the already-loaded pages rendered.
 */
export class AiAppLogsError extends Error {
  constructor(public readonly errorKind: AiAppFetchErrorKind) {
    super(`ai-app-logs: ${errorKind}`);
    this.name = 'AiAppLogsError';
  }
}

/** Lines requested per scroll-step. Typical logs land in 1–3 pages. */
const AI_APP_LOGS_PAGE_SIZE = 500;
/**
 * CloudWatch can return empty pages WITH a nextToken over sparse windows, so
 * each scroll-step skips a few of those before giving up its turn. These
 * bounds end the step, not the log — a returned token lets the next step
 * (user keeps scrolling) resume where this one stopped.
 */
const AI_APP_LOGS_MAX_SKIPS = 5;
const AI_APP_LOGS_TIME_BUDGET_MS = 8_000;

/**
 * Server ordering is not documented, so display order is enforced per page:
 * DESCENDING by timestamp (stable, so equal/unparseable stamps keep arrival
 * order). The log table reads newest-first — the latest lines are why the
 * modal was opened — and scrolling down loads earlier history.
 * logTimestampSortValue does the comparing: the runner has been seen sending
 * string timestamps, and a numbers-only comparator silently no-ops on those.
 */
function sortLogEvents(events: AiAppLogEvent[]): AiAppLogEvent[] {
  return [...events].sort((a, b) => logTimestampSortValue(b.timestamp) - logTimestampSortValue(a.timestamp));
}

/**
 * Fetch ONE page of a stream's logs, resuming from `nextToken` when given.
 * A bounded follow-up loop exists only to skip CloudWatch's
 * empty-page-with-token responses inside a single step.
 *
 * Termination rules (unit-tested):
 * - first NON-EMPTY page → done; `nextToken` returned iff it advanced (more
 *   log remains).
 * - empty page with no token, or a token equal to the one we sent →
 *   end-of-stream, no nextToken (CloudWatch never nulls the token; a repeated
 *   token is the real end signal).
 * - skip/time budget exhausted while skipping empties → empty page WITH the
 *   last token, so the next scroll-step resumes instead of losing the cursor.
 * - AbortError is RETHROWN as-is — a cancelled fetch must not cache anything.
 *   Any other failure throws AiAppLogsError so the modal can discriminate
 *   forbidden/not-found from transient trouble.
 */
export async function fetchAiAppLogsPage(
  uid: string,
  stream: AiAppLogStream,
  opts: { signal?: AbortSignal; sinceMinutes?: number; nextToken?: string; environment?: AiAppTargetEnvironment } = {},
): Promise<AiAppLogsPage> {
  const { signal, sinceMinutes, environment } = opts;
  const startedAt = Date.now();
  let sentToken = opts.nextToken;

  for (let skip = 0; skip < AI_APP_LOGS_MAX_SKIPS; skip++) {
    // order=desc: the web-api assembles the newest-first view (the runner only
    // pages forward) — page 1 is the log's true tail and nextToken walks
    // EARLIER into history. Desc responses are allowlisted {events, nextToken}
    // with numeric timestamps.
    const params = new URLSearchParams({ order: 'desc', limit: String(AI_APP_LOGS_PAGE_SIZE) });
    if (sinceMinutes !== undefined) params.set('sinceMinutes', String(sinceMinutes));
    if (environment) params.set('environment', environment);
    if (sentToken !== undefined) params.set('nextToken', sentToken);

    let response: Response | undefined;
    try {
      // Member-JWT routes (creator-or-directory-admin, enforced server-side).
      // The agent's deploy-token routes live at /logs/{stream} — not these.
      response = await customFetch(
        `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/${stream}-logs?${params.toString()}`,
        { method: 'GET', signal },
        true,
      );
    } catch (error) {
      // Name check, not instanceof: fetch aborts reject with a DOMException,
      // which is not `instanceof Error` in browsers.
      if ((error as { name?: string } | null)?.name === 'AbortError') {
        throw error;
      }
      throw new AiAppLogsError('network');
    }

    // customFetch resolves undefined only on its logout/refresh-failure paths.
    if (!response) {
      throw new AiAppLogsError('network');
    }
    if (!response.ok) {
      throw new AiAppLogsError(
        response.status === 403 ? 'forbidden' : response.status === 404 ? 'not-found' : 'network',
      );
    }

    const body = await response.json().catch(() => null);
    const pageEvents: AiAppLogEvent[] = Array.isArray(body?.events)
      ? body.events.filter((e: unknown): e is AiAppLogEvent => typeof (e as AiAppLogEvent)?.message === 'string')
      : [];
    const nextToken: string | undefined = typeof body?.nextToken === 'string' ? body.nextToken : undefined;
    const tokenAdvanced = !!nextToken && nextToken !== sentToken;

    if (pageEvents.length > 0) {
      return { events: sortLogEvents(pageEvents), nextToken: tokenAdvanced ? nextToken : undefined };
    }

    if (!tokenAdvanced) {
      return { events: [] };
    }
    sentToken = nextToken;
    if (Date.now() - startedAt > AI_APP_LOGS_TIME_BUDGET_MS) {
      return { events: [], nextToken: sentToken };
    }
  }

  return { events: [], nextToken: sentToken };
}

export interface AiAppAllowedMember {
  uid: string;
  name: string;
  image: string | null;
  addedAt: string;
}

export interface AiAppAccessSettings {
  access: AiAppAccessMode;
  directLinkGateReady: boolean;
  members: AiAppAllowedMember[];
  preview?: AiAppAccessSettings;
}

export interface AiAppAccessCandidate {
  uid: string;
  name: string;
  image: string | null;
  teamName: string | null;
  /** Members without AI Apps access could never open the app, so the picker hides them. */
  hasAiAppsAccess: boolean;
  alreadyAdded: boolean;
}

export interface AiAppAccessResult {
  data: AiAppAccessSettings | null;
  error: string | null;
}

async function parseAccessResponse(response: Response | undefined, fallback: string): Promise<AiAppAccessResult> {
  if (!response) {
    return { data: null, error: fallback };
  }
  if (!response.ok) {
    let message = fallback;
    if (response.status === 403) {
      message = 'Only the app creator or a directory admin can manage access.';
    } else if (response.status === 404) {
      message = 'This app no longer exists.';
    } else {
      try {
        const body = await response.json();
        if (typeof body?.message === 'string' && body.message) {
          message = body.message;
        }
      } catch {
        // Non-JSON error body — keep the generic message.
      }
    }
    return { data: null, error: message };
  }
  return { data: await response.json(), error: null };
}

/** Access mode + whitelist. Creator or directory admin only. */
export async function fetchAiAppAccess(uid: string): Promise<AiAppAccessResult> {
  const response = await customFetch(`${AI_APPS_API_URL}/${encodeURIComponent(uid)}/access`, { method: 'GET' }, true);
  return parseAccessResponse(response, 'Could not load who has access. Please try again.');
}

/** Replaces the access mode and the WHOLE whitelist (the backend keeps the list while the app is OPEN). */
export async function saveAiAppAccess(
  uid: string,
  input: { access: AiAppAccessMode; memberUids: string[]; environment?: AiAppTargetEnvironment },
): Promise<AiAppAccessResult> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/access`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    true,
  );
  return parseAccessResponse(response, 'Saving failed. Please try again.');
}

export interface AiAppAdminView {
  memberUid: string;
  name: string;
  email: string | null;
  image: string | null;
}

export interface AiAppAudienceMemberView {
  uid: string;
  name: string;
  email: string | null;
  image?: string | null;
  teamName?: string | null;
  role?: string | null;
}

export interface AiAppAudienceSettings {
  policyCodes: string[];
  permissionCodes: string[];
  members: AiAppAudienceMemberView[];
  path: string | null;
  iconUrl: string | null;
}

export interface AiAppAudienceOptions {
  policies: Array<{ code: string; name: string }>;
  permissions: Array<{ code: string; description: string | null }>;
}

async function parseJsonResult<T>(
  response: Response | undefined,
  fallback: string,
): Promise<{ data: T | null; error: string | null }> {
  if (!response) return { data: null, error: fallback };
  if (!response.ok) {
    let message = fallback;
    if (response.status === 403) message = 'You cannot manage this app.';
    else if (response.status === 404) message = 'This app no longer exists.';
    else {
      try {
        const body = await response.json();
        if (typeof body?.message === 'string' && body.message) message = body.message;
      } catch {
        // Non-JSON error body — keep the generic message.
      }
    }
    return { data: null, error: message };
  }
  return { data: await response.json(), error: null };
}

export async function fetchAiAppAdmins(uid: string) {
  const response = await customFetch(`${AI_APPS_API_URL}/${encodeURIComponent(uid)}/admins`, { method: 'GET' }, true);
  return parseJsonResult<{ admins: AiAppAdminView[] }>(response, 'Could not load app admins.');
}

export async function addAiAppAdmin(uid: string, memberUid: string) {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/admins`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberUid }) },
    true,
  );
  return parseJsonResult<{ admins: AiAppAdminView[] }>(response, 'Could not add that admin.');
}

export async function removeAiAppAdmin(uid: string, memberUid: string) {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/admins/${encodeURIComponent(memberUid)}`,
    { method: 'DELETE' },
    true,
  );
  return parseJsonResult<{ admins: AiAppAdminView[] }>(response, 'Could not remove that admin.');
}

export type AiAppOwnerView = { uid: string; name: string; image: string | null };

/** Owners from the API, or the primary owner when an older API omits `owners`. */
export function getAiAppOwners(app: Pick<AiApp, 'member' | 'owners'>): AiAppOwnerView[] {
  if (app.owners?.length) return app.owners;
  return app.member ? [app.member] : [];
}

export function formatAiAppOwnerNames(owners: Array<{ name: string }>): string {
  const names = owners.map((owner) => owner.name).filter(Boolean);
  if (names.length === 0) return 'its creator';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

export async function addAiAppOwner(uid: string, memberUid: string) {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/owners`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberUid }) },
    true,
  );
  return parseJsonResult<{ owners: AiAppOwnerView[] }>(response, 'Could not add that owner.');
}

export async function removeAiAppOwner(uid: string, memberUid: string) {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/owners/${encodeURIComponent(memberUid)}`,
    { method: 'DELETE' },
    true,
  );
  return parseJsonResult<{ owners: AiAppOwnerView[] }>(response, 'Could not remove that owner.');
}

export async function fetchAiAppAudience(uid: string) {
  const response = await customFetch(`${AI_APPS_API_URL}/${encodeURIComponent(uid)}/audience`, { method: 'GET' }, true);
  return parseJsonResult<AiAppAudienceSettings>(response, 'Could not load the audience.');
}

export async function saveAiAppAudience(
  uid: string,
  input: { policyCodes: string[]; permissionCodes: string[]; memberUids: string[] },
) {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/audience`,
    { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) },
    true,
  );
  return parseJsonResult<AiAppAudienceSettings>(response, 'Could not save the audience.');
}

export async function fetchAiAppAudienceOptions(uid: string) {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/audience/options`,
    { method: 'GET' },
    true,
  );
  return parseJsonResult<AiAppAudienceOptions>(response, 'Could not load audience options.');
}

export async function searchAiAppAudienceMembers(uid: string, search: string) {
  const params = new URLSearchParams({ search });
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/audience/members?${params}`,
    { method: 'GET' },
    true,
  );
  return parseJsonResult<AiAppAudienceMemberView[]>(response, 'Could not search members.');
}

export interface AiAppPublicPathsSettings {
  publicPaths: string[];
  publicPathsGateReady: boolean;
}

export interface AiAppPublicPathsResult {
  data: AiAppPublicPathsSettings | null;
  /** On a 400 the backend's message names each invalid pattern and why. */
  error: string | null;
}

async function parsePublicPathsResponse(
  response: Response | undefined,
  fallback: string,
): Promise<AiAppPublicPathsResult> {
  if (!response) {
    return { data: null, error: fallback };
  }
  if (!response.ok) {
    let message = fallback;
    if (response.status === 403) {
      message = 'Only the app creator or a directory admin can manage public endpoints.';
    } else if (response.status === 404) {
      message = 'This app no longer exists.';
    } else {
      try {
        const body = await response.json();
        if (typeof body?.message === 'string' && body.message) {
          message = body.message;
        }
      } catch {
        // Non-JSON error body — keep the generic message.
      }
    }
    return { data: null, error: message };
  }
  return { data: await response.json(), error: null };
}

/** Public path patterns of one app. Creator or directory admin only. */
export async function fetchAiAppPublicPaths(uid: string): Promise<AiAppPublicPathsResult> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/public-paths`,
    { method: 'GET' },
    true,
  );
  return parsePublicPathsResponse(response, 'Could not load public endpoints. Please try again.');
}

/** Replaces the WHOLE public path list (`[]` clears it). Applies on the next request — no redeploy. */
export async function saveAiAppPublicPaths(uid: string, publicPaths: string[]): Promise<AiAppPublicPathsResult> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/public-paths`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicPaths }),
    },
    true,
  );
  return parsePublicPathsResponse(response, 'Saving failed. Please try again.');
}

/** Member name search for the whitelist picker; an empty list on any failure. */
export async function searchAiAppAccessCandidates(
  uid: string,
  search: string,
  environment: AiAppTargetEnvironment = 'prod',
): Promise<AiAppAccessCandidate[]> {
  try {
    const params = new URLSearchParams({ search, environment });
    const response = await customFetch(
      `${AI_APPS_API_URL}/${encodeURIComponent(uid)}/access/candidates?${params}`,
      { method: 'GET' },
      true,
    );
    if (!response || !response.ok) {
      return [];
    }
    return response.json();
  } catch {
    return [];
  }
}

export interface UpdateAiAppPatch {
  name?: string;
  description?: string;
  /** MD/HTML text; explicit null clears the stored one-pager. */
  prd?: string | null;
  /** Replaces the whole tag list. */
  tags?: string[];
  /** LabOS Give feedback on the open app. */
  feedbackEnabled?: boolean;
}

export interface UpdateAiAppResult {
  app: AiApp | null;
  error: string | null;
}

async function parseUpdateResponse(response: Response | undefined): Promise<UpdateAiAppResult> {
  if (!response) {
    return { app: null, error: 'Saving failed. Please try again.' };
  }
  if (!response.ok) {
    let message = 'Saving failed. Please try again.';
    if (response.status === 404) {
      message = 'This app no longer exists.';
    } else {
      try {
        const body = await response.json();
        if (typeof body?.message === 'string' && body.message) {
          message = body.message;
        }
      } catch {
        // Non-JSON error body — keep the generic message.
      }
    }
    return { app: null, error: message };
  }

  return { app: await response.json(), error: null };
}

/** Metadata-only edit (including clearing the one-pager with `prd: null`) — never triggers a redeploy. */
export async function updateAiApp(uid: string, patch: UpdateAiAppPatch): Promise<UpdateAiAppResult> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    },
    true,
  );

  return parseUpdateResponse(response);
}

export interface UpdateAiAppFileInput {
  name?: string;
  description?: string;
  tags?: string[];
  /** LabOS Give feedback on the open app. Sent as `"true"` / `"false"`. */
  feedbackEnabled?: boolean;
  /** The one-pager file itself — the backend derives `prd` from its contents. */
  file: File;
}

/**
 * Setting or replacing the one-pager goes through multipart, not JSON: the
 * backend wants the file itself (`-F file=@one-pager.md`), not its text
 * inlined as `prd`. Never set a Content-Type header here — the browser must
 * generate the multipart boundary itself (customFetch only adds Authorization).
 */
export async function updateAiAppFile(uid: string, input: UpdateAiAppFileInput): Promise<UpdateAiAppResult> {
  const formData = new FormData();
  if (input.name !== undefined) formData.append('name', input.name);
  if (input.description !== undefined) formData.append('description', input.description);
  // Multipart carries the list as a JSON string; the backend parses it back.
  if (input.tags !== undefined) formData.append('tags', JSON.stringify(input.tags));
  if (input.feedbackEnabled !== undefined) formData.append('feedbackEnabled', String(input.feedbackEnabled));
  formData.append('file', input.file);

  const response = await customFetch(
    `${AI_APPS_API_URL}/${encodeURIComponent(uid)}`,
    { method: 'PATCH', body: formData },
    true,
  );

  return parseUpdateResponse(response);
}

export interface DeleteAiAppResult {
  ok: boolean;
  error: string | null;
}

/** Removes the app for everyone, including its one-pager and stored secrets. 404 counts as success (already gone). */
export async function deleteAiApp(uid: string): Promise<DeleteAiAppResult> {
  const response = await customFetch(`${AI_APPS_API_URL}/${encodeURIComponent(uid)}`, { method: 'DELETE' }, true);

  if (!response) {
    return { ok: false, error: 'Deleting failed. Please try again.' };
  }
  if (!response.ok && response.status !== 404) {
    let message = 'Deleting failed. Please try again.';
    try {
      const body = await response.json();
      if (typeof body?.message === 'string' && body.message) {
        message = body.message;
      }
    } catch {
      // Non-JSON error body — keep the generic message.
    }
    return { ok: false, error: message };
  }

  return { ok: true, error: null };
}

/** Single source of truth for "this app has a one-pager" — gates the badge, the viewer, and edit seeding. */
export function hasPrd(app: Pick<AiApp, 'prd'>): boolean {
  return typeof app.prd === 'string' && app.prd.trim().length > 0;
}

export interface FetchPrdContentResult {
  content: string | null;
  error: string | null;
}

/**
 * The `prd` field is a direct S3 URL; the bucket has no CORS policy, so it
 * can't be fetched from the browser. Routed through our own API so the fetch
 * happens server-side, with the URL validated there against the expected S3
 * host/prefix.
 */
export async function fetchAiAppPrdContent(prdUrl: string): Promise<FetchPrdContentResult> {
  try {
    const response = await fetch(`/api/ai-apps/prd?url=${encodeURIComponent(prdUrl)}`);
    const body = await response.json().catch(() => null);

    if (!response.ok) {
      return { content: null, error: body?.error ?? 'One-pager could not be loaded' };
    }

    return { content: body?.content ?? '', error: null };
  } catch {
    return { content: null, error: 'One-pager could not be loaded' };
  }
}

export interface FetchPrdSizeResult {
  size: number | null;
  error: string | null;
}

/** HEAD-only variant of fetchAiAppPrdContent — used by the edit modal's existing-file preview card. */
export async function fetchAiAppPrdSize(prdUrl: string): Promise<FetchPrdSizeResult> {
  try {
    const response = await fetch(`/api/ai-apps/prd?url=${encodeURIComponent(prdUrl)}`, { method: 'HEAD' });
    if (!response.ok) {
      return { size: null, error: 'Could not determine file size' };
    }

    const contentLength = response.headers.get('content-length');
    return { size: contentLength ? Number(contentLength) : null, error: null };
  } catch {
    return { size: null, error: 'Could not determine file size' };
  }
}

export type ConnectStatus = 'pending' | 'approved' | 'denied' | 'expired';

export interface ConnectSession {
  sessionId: string;
  userCode?: string;
  clientName: string | null;
  status: ConnectStatus;
  expiresAt: string;
}

/**
 * Connect-session display info for the LabOS approval page. Public (no token
 * required) and returns no secrets, so we use a plain fetch to avoid the
 * auth-wrapper's logout-on-missing-token side effect for not-yet-signed-in users.
 */
export async function fetchConnectSession(sessionId: string): Promise<ConnectSession | null> {
  const response = await fetch(`${AI_APPS_API_URL}/connect/${encodeURIComponent(sessionId)}`, { method: 'GET' });

  if (!response || !response.ok) {
    return null;
  }

  return response.json();
}

export type ApproveConnectResult = { status: ConnectStatus } | { status: 'invalidCode'; message: string };

/** Approve a connect session (mints the agent's deploy token). Requires login + ai_apps.write + agent's userCode. */
export async function approveConnectSession(sessionId: string, userCode: string): Promise<ApproveConnectResult | null> {
  const response = await customFetch(
    `${AI_APPS_API_URL}/connect/${encodeURIComponent(sessionId)}/approve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userCode }),
    },
    true,
  );

  if (!response) {
    return null;
  }
  if (response.status === 400) {
    const body = await response.json().catch(() => null);
    return {
      status: 'invalidCode',
      message:
        typeof body?.message === 'string' && body.message.trim()
          ? body.message
          : 'The code does not match the one your agent showed.',
    };
  }
  // 403 (no permission / no member) still returns a body we can surface as denied.
  if (response.status === 403) {
    return { status: 'denied' };
  }
  if (!response.ok) {
    return null;
  }

  return response.json();
}

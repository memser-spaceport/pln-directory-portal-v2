'use client';

import { Fragment, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import InfiniteScroll from 'react-infinite-scroll-component';

import { useAiAppsAnalytics } from '@/analytics/ai-apps.analytics';
import { Modal } from '@/components/common/Modal/Modal';
import { Button } from '@/components/common/Button/Button';
import { CloseIcon } from '@/components/icons';
import { PillSwitch } from '@/components/ui/PillSwitch';
import {
  AiApp,
  AiAppLogEvent,
  AiAppLogStream,
  AiAppTargetEnvironment,
  aiAppStatusLabel,
  aiAppTarget,
} from '@/services/ai-apps/ai-apps.service';
import {
  deriveLogLevel,
  formatLogTimestamp,
  initialLogStream,
  stripCriLogPrefix,
  stripLogControlSequences,
} from '@/services/ai-apps/ai-apps-logs.utils';
import { useAiAppLogs, RUNTIME_WINDOW_LABEL } from '@/services/ai-apps/hooks/useAiAppLogs';

import s from './DeploymentLogsModal.module.scss';

const TITLE_ID = 'deployment-logs-title';
const PANEL_ID = 'deployment-logs-panel';

interface Props {
  app: AiApp;
  onClose: () => void;
}

interface PreparedLine {
  key: string;
  text: string;
  searchText: string;
  level: 'error' | 'warn' | null;
  /** "Jul 23" — empty when the raw value didn't parse. */
  date: string;
  /** "14:24:24", or the raw value verbatim when unparseable. */
  clock: string;
  /** Full "Jul 23 14:24:24" (or raw) — the export line's prefix. */
  time: string;
  /** Runner deployment the line came from, when the backend reports it. */
  deploymentId?: string;
}

/**
 * Prepared once per loaded snapshot: prefix/control-sequence stripping, level
 * derivation, and timestamp formatting never run per keystroke or per render.
 * The CRI framing is stripped because the event's own timestamp already fills
 * the table's second column — keeping it would print every time twice.
 */
function prepareLines(events: AiAppLogEvent[] | null): PreparedLine[] {
  if (!events) return [];
  return events.map((event, i) => {
    const text = stripLogControlSequences(stripCriLogPrefix(event.message));
    const time = formatLogTimestamp(event.timestamp);
    // formatLogTimestamp yields "MMM d HH:mm:ss" for anything parseable; a raw
    // fallback value stays whole and rides in the clock slot.
    const parts = /^[A-Z][a-z]{2} \d{1,2} \d{2}:\d{2}:\d{2}$/.test(time) ? time.split(' ') : null;
    return {
      key: `${event.timestamp}-${i}`,
      deploymentId: event.deploymentId,
      text,
      searchText: text.toLowerCase(),
      level: deriveLogLevel(text),
      date: parts ? `${parts[0]} ${parts[1]}` : '',
      clock: parts ? parts[2] : time,
      time,
    };
  });
}

/**
 * Read-only troubleshooting view of an app's two log sources: Build (finite,
 * one per deploy attempt) and Runtime (the pod's stdout/stderr over a
 * retention window). One NEWEST-FIRST table per stream: the backend's
 * `order=desc` mode serves the log's true tail as page 1 (it assembles the
 * newest-first view server-side — the runner itself only pages forward), and
 * each further page walks EARLIER into history. The latest line is therefore
 * at the top on open, and scrolling toward the bottom auto-loads earlier
 * lines via react-infinite-scroll-component (the house pattern — see
 * JobsContent, TeamList, OutreachInvestorTable), with a manual "Load earlier
 * logs" row as the keyboard / retry fallback.
 *
 * Scroll-triggered loading is only safe BECAUSE pages arrive newest-to-oldest:
 * an appended page's older lines sort in BELOW the reader, so the bottom
 * threshold un-triggers until they scroll again. (Under the old forward
 * paging, bottom-triggered loaders chain-fetched entire windows — appends
 * landed above the reader and the trigger never released. Don't revisit
 * without that history.) Refresh restarts from page 1; live tailing stays out
 * of v1.
 *
 * Must be conditionally rendered by the parent (`action && <Modal/>`): closing
 * unmounts it, which is what aborts an in-flight fetch (the queryFn consumes
 * React Query's signal). Keeping it mounted behind `isOpen` would leak fetches.
 *
 * Log content can carry injected secrets and member PII, so the pane, search
 * input, and export button are `ph-no-capture` (PostHog session replay /
 * autocapture must never see log text), messages render as text nodes only,
 * and analytics events carry counts — never content.
 */
export function DeploymentLogsModal({ app, onClose }: Props) {
  const analytics = useAiAppsAnalytics();

  // Mount-time default (see initialLogStream): a failed deploy opens on the
  // failing stream, in-flight on build, healthy on runtime. Never switched by
  // effects — the tab must not move under the reader when a status poll lands.
  const [stream, setStream] = useState<AiAppLogStream>(() => initialLogStream(app));
  const [environment, setEnvironment] = useState<AiAppTargetEnvironment>('prod');
  const [query, setQuery] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Lazy streams: only a tab the reader has visited fetches. Page 1 of a
  // stream costs the backend a full runner walk (order=desc is assembled
  // server-side), so opening the modal for build logs must not also pay the
  // runtime walk. Trade-off: the unvisited tab shows no line count until
  // opened. Once visited, a stream stays enabled — flipping enabled off would
  // drop its cache on tab switches.
  const [visited, setVisited] = useState<Record<AiAppLogStream, boolean>>(() => ({
    build: stream === 'build',
    runtime: stream === 'runtime',
  }));
  const build = useAiAppLogs(app.uid, 'build', { enabled: visited.build, environment });
  const runtime = useAiAppLogs(app.uid, 'runtime', { enabled: visited.runtime, environment });
  const active = stream === 'build' ? build : runtime;

  const buildLines = useMemo(() => prepareLines(build.events), [build.events]);
  const runtimeLines = useMemo(() => prepareLines(runtime.events), [runtime.events]);
  const lines = stream === 'build' ? buildLines : runtimeLines;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((line) => line.searchText.includes(q));
  }, [lines, query]);

  // Newest-first, so the first line carrying a deploymentId not seen above it
  // is where an EARLIER deployment's output starts. Marked once per
  // deployment, not on every neighbour change: during a rollover the old and
  // new pods log concurrently for a while and their lines interleave.
  const earlierDeploymentStarts = useMemo(() => {
    const seen = new Set<string>();
    const starts = new Set<string>();
    for (const line of filtered) {
      if (!line.deploymentId) continue;
      if (!seen.has(line.deploymentId) && seen.size > 0) starts.add(line.key);
      seen.add(line.deploymentId);
    }
    return starts;
  }, [filtered]);

  const paneRef = useRef<HTMLDivElement>(null);
  const buildTabRef = useRef<HTMLButtonElement>(null);
  const runtimeTabRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Newest-first: the top of the table IS the latest line, so the view always
  // starts (and re-starts on tab switch / refresh) at the top. Only the first
  // page anchors — appended history never moves the scroll position, because
  // re-anchoring after an append would pin the sentinel in view and turn it
  // into a request loop.
  useEffect(() => {
    const pane = paneRef.current;
    if (!pane || active.pageCount !== 1) return;
    pane.scrollTop = 0;
    // `lines` is the render trigger: anchor once the first page's rows exist.
  }, [lines, stream, active.pageCount]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const switchStream = (next: AiAppLogStream) => {
    if (next === stream) return;
    setStream(next);
    setVisited((v) => (v[next] ? v : { ...v, [next]: true }));
    setQuery('');
    analytics.onDeploymentLogsTabSwitched(app.uid, next, environment);
  };

  // WAI-ARIA tabs: arrow keys move and activate; roving tabindex below.
  const handleTablistKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = stream === 'build' ? 'runtime' : 'build';
    switchStream(next);
    (next === 'build' ? buildTabRef : runtimeTabRef).current?.focus();
  };

  // Refresh restarts both streams from page 1 — a plain refetch would replay
  // every page the reader had scrolled through.
  const handleRefresh = () => {
    setIsRefreshing(true);
    Promise.allSettled([build.refresh(), runtime.refresh()]).then(() => {
      setIsRefreshing(false);
      setAnnouncement('Logs refreshed');
    });
  };

  const handleExport = () => {
    const text = filtered.map((line) => `${line.time}  ${line.text}`).join('\n');
    const setTransient = (state: 'copied' | 'failed') => {
      setCopyState(state);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopyState('idle'), 1600);
    };
    if (!navigator.clipboard) {
      setTransient('failed');
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => {
        setTransient('copied');
        setAnnouncement('Logs copied to clipboard');
        analytics.onDeploymentLogsExported(app.uid, stream, filtered.length, environment);
      },
      () => setTransient('failed'),
    );
  };

  const isEmpty = !!active.events && active.events.length === 0 && !active.hasMore && !active.errorKind;

  const targetStatus = aiAppTarget(app, environment).status;
  const statusChip =
    targetStatus === 'ERROR'
      ? { label: 'Deploy failed', className: s.statusFailed }
      : targetStatus === 'DEPLOYING'
        ? { label: 'Deploying', className: s.statusDeploying }
        : targetStatus === 'READY'
          ? { label: 'Live', className: s.statusLive }
          : { label: aiAppStatusLabel(targetStatus), className: s.statusLive };

  const tabs: { key: AiAppLogStream; label: string; count: string | null; ref: typeof buildTabRef }[] = [
    // A trailing + marks "more pages remain" — the count is lines loaded, not the log's size.
    {
      key: 'build',
      label: 'Build',
      count: build.events ? `${buildLines.length}${build.hasMore ? '+' : ''}` : null,
      ref: buildTabRef,
    },
    {
      key: 'runtime',
      label: 'Runtime',
      count: runtime.events ? `${runtimeLines.length}${runtime.hasMore ? '+' : ''}` : null,
      ref: runtimeTabRef,
    },
  ];

  // The last row: InfiniteScroll auto-loads as the reader nears it; the
  // button is the keyboard fallback, and Retry takes over on a failed page.
  // Against a backend that ignored order=desc (pagesNewestFirst false) the
  // labels drop the "earlier" claim — forward pages actually bring newer
  // lines — and only the manual button remains.
  const loadMoreLabel = active.pagesNewestFirst ? 'Load earlier logs' : 'Load more logs';
  const loadMoreRow = active.hasMore && !query.trim() && (
    <tr className={s.loadMoreRow}>
      <td colSpan={2}>
        {active.loadMoreFailed ? (
          <span className={s.loadMoreFailed}>
            Couldn’t load more lines.{' '}
            <button type="button" className={s.loadMoreBtn} onClick={active.loadMore}>
              Retry
            </button>
          </span>
        ) : active.isLoadingMore ? (
          <span className={s.loadMoreHint}>Loading…</span>
        ) : (
          <button type="button" className={s.loadMoreBtn} onClick={active.loadMore}>
            {loadMoreLabel}
          </button>
        )}
      </td>
    </tr>
  );

  const renderBody = () => {
    if (active.isLoading || isRefreshing) {
      return (
        <div className={s.skeleton} aria-hidden>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className={s.skeletonRow} style={{ width: `${55 + ((i * 17) % 40)}%` }} />
          ))}
        </div>
      );
    }

    // Whole-stream failure — nothing loaded at all.
    if (active.errorKind) {
      const title =
        active.errorKind === 'forbidden'
          ? 'You don’t have access to logs for this app.'
          : active.errorKind === 'not-found'
            ? 'Logs for this app could not be found.'
            : 'Unable to load logs. Please try again later.';
      return (
        <div className={s.stateBlock}>
          <p className={s.stateTitle}>{title}</p>
          {active.errorKind === 'network' && (
            <Button style="border" variant="neutral" size="s" onClick={() => active.refresh()}>
              Retry
            </Button>
          )}
        </div>
      );
    }

    if (isEmpty) {
      return (
        <div className={s.stateBlock}>
          <p className={s.stateTitle}>
            {stream === 'build' ? 'No build logs available.' : 'No runtime logs in this window.'}
          </p>
          <p className={s.stateText}>
            {stream === 'build'
              ? 'Logs may have expired from retention, or no build has produced output yet.'
              : `Only the ${RUNTIME_WINDOW_LABEL} of runtime output is shown.`}
          </p>
        </div>
      );
    }

    // A step can come back empty while the log continues (sparse window) —
    // offer the cursor to the reader instead of a dead end.
    if (lines.length === 0 && active.hasMore) {
      return (
        <div className={s.stateBlock}>
          <p className={s.stateTitle}>No lines in this part of the log yet.</p>
          <Button style="border" variant="neutral" size="s" onClick={active.loadMore}>
            {active.isLoadingMore ? 'Loading…' : loadMoreLabel}
          </Button>
        </div>
      );
    }

    if (filtered.length === 0) {
      return (
        <div className={s.stateBlock}>
          <p className={s.stateTitle}>No lines match “{query.trim()}”.</p>
          <Button style="border" variant="neutral" size="s" onClick={() => setQuery('')}>
            Clear search
          </Button>
        </div>
      );
    }

    // The prototype's two-column table: message takes the slack, the timestamp
    // is a fixed right rail split into a muted date and a dark clock. The
    // tableWrap div stays the scroll container; InfiniteScroll only watches it
    // (style overflow:unset per house usage) and fires `next` near its bottom.
    return (
      <div
        ref={paneRef}
        id="deployment-logs-scroll"
        className={`${s.tableWrap} ph-no-capture`}
        role="region"
        aria-label="Deployment logs"
        tabIndex={0}
      >
        <InfiniteScroll
          scrollableTarget="deployment-logs-scroll"
          dataLength={filtered.length}
          // pagesNewestFirst guards against a backend without order=desc: it
          // ignores the param and serves forward pages, where scroll-loading
          // chain-fetches (appends land above the reader and the bottom
          // trigger never releases). Manual paging only in that case.
          hasMore={active.hasMore && active.pagesNewestFirst && !query.trim() && !active.loadMoreFailed}
          next={active.loadMore}
          loader={null}
          style={{ overflow: 'unset' }}
        >
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Message</th>
                <th scope="col">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((line) => {
                return (
                  <Fragment key={line.key}>
                    {earlierDeploymentStarts.has(line.key) && (
                      <tr className={s.deploymentBoundary}>
                        <td colSpan={2}>
                          Earlier deployment <code>{line.deploymentId}</code> starts here — its lines can briefly
                          interleave with the newer deploy during the rollover
                        </td>
                      </tr>
                    )}
                    <tr className={line.level ? s[line.level] : undefined}>
                      <td className={s.messageCell}>
                        {line.level && (
                          <>
                            <span className={s.levelDot} aria-hidden />
                            <span className={s.srOnly}>{line.level === 'error' ? 'Error: ' : 'Warning: '}</span>
                          </>
                        )}
                        <span className={s.messageText}>{line.text}</span>
                      </td>
                      <td>
                        <span className={s.timeCell}>
                          {line.date && <span className={s.date}>{line.date}</span>}
                          <span className={s.time}>{line.clock}</span>
                        </span>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
              {loadMoreRow}
            </tbody>
          </table>
        </InfiniteScroll>
      </div>
    );
  };

  return (
    <Modal isOpen onClose={onClose} className={s.modal} ariaLabelledBy={TITLE_ID} lockScroll inertBackground>
      <div className={s.content}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <h2 className={s.title} id={TITLE_ID}>
              Deployment logs
            </h2>
            <div className={s.metaRow}>
              <span className={s.appName}>{app.name}</span>
              <PillSwitch
                kind="toggle"
                label="Log environment"
                options={(['prod', 'preview'] as const)
                  .filter((value) => value === 'prod' || app.canViewPreview)
                  .map((value) => ({ value, label: value === 'prod' ? 'Production' : 'Preview' }))}
                value={environment}
                onChange={(value) => {
                  if (environment === value) return;
                  analytics.onEnvironmentSelected({ environment: value, surface: 'logs' });
                  setEnvironment(value);
                }}
                className={s.environment}
                optionClassName={s.environmentOption}
                activeOptionClassName={s.environmentOptionActive}
                pillClassName={s.environmentPill}
              />
              <span className={`${s.status} ${statusChip.className}`}>{statusChip.label}</span>
            </div>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            <CloseIcon width={20} height={20} />
          </button>
        </div>

        <div className={s.tabs} role="tablist" aria-label="Log stream" onKeyDown={handleTablistKeyDown}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              ref={tab.ref}
              type="button"
              role="tab"
              id={`deployment-logs-tab-${tab.key}`}
              aria-selected={stream === tab.key}
              aria-controls={PANEL_ID}
              tabIndex={stream === tab.key ? 0 : -1}
              className={s.tab}
              data-active={stream === tab.key}
              onClick={() => switchStream(tab.key)}
            >
              {tab.label}
              {tab.count !== null && <span className={s.tabCount}>{tab.count}</span>}
            </button>
          ))}
          {stream === 'runtime' && <span className={s.streamNote}>{RUNTIME_WINDOW_LABEL}</span>}
        </div>

        <div className={s.panel} role="tabpanel" id={PANEL_ID} aria-labelledby={`deployment-logs-tab-${stream}`}>
          <div className={s.toolbar}>
            <input
              className={`${s.search} ph-no-capture`}
              type="search"
              value={query}
              placeholder={active.hasMore ? 'Search loaded logs' : 'Search logs'}
              aria-label="Search deployment logs"
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="button" className={s.toolBtn} onClick={handleRefresh} disabled={isRefreshing}>
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <button
              type="button"
              className={`${s.toolBtn} ph-no-capture`}
              onClick={handleExport}
              disabled={filtered.length === 0}
              title="Copy the lines currently shown (filtered) to the clipboard"
            >
              {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Export'}
            </button>
          </div>

          {targetStatus === 'DEPLOYING' && (
            <p className={s.deployingNote}>Deploy in progress — use Refresh to pull the latest lines.</p>
          )}

          {renderBody()}
        </div>

        <div className={s.footer}>
          <span className={s.count}>
            {query.trim() ? (
              <>
                Showing <strong>{filtered.length}</strong> of {lines.length} loaded events
              </>
            ) : (
              <>
                <strong>{lines.length}</strong> events
              </>
            )}
            {active.hasMore &&
              (active.pagesNewestFirst ? ' · newest first — scroll for earlier logs' : ' · more lines available')}
          </span>
          <Button style="border" variant="neutral" size="s" onClick={onClose}>
            Close
          </Button>
        </div>

        <span className={s.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    </Modal>
  );
}

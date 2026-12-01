'use client';

import { LabosAgentLaunchBar } from '@/components/core/labos-agent/LabosAgentLaunchBar/LabosAgentLaunchBar';
import { McpLaunchBar } from '@/components/core/mcp-hints/McpLaunchBar';
import { useLabosAgentAccessState } from '@/services/labos-agent/hooks/useLabosAgentAccess';

/**
 * The launch bar slot of SiteHeader (LAB-3486): one bar at a time. Members with agent access get the LabOS agent bar
 * (also with an MCP connection), and never the MCP bar, even after they close theirs. Members without access keep the
 * MCP bar as it was (LAB-3033). Nothing shows until `GET /v1/labos-agent/access` answers, so no bar flashes.
 */
export function LaunchBar() {
  const access = useLabosAgentAccessState();
  if (access === 'unknown') return null;
  return access === 'on' ? <LabosAgentLaunchBar /> : <McpLaunchBar />;
}

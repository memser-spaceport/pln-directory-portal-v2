import { readFileSync } from 'fs';
import path from 'path';

/* LAB-3481: Overview | Chat is the shared Tabs row, not a row that swaps a border. */
describe('Agent session Overview | Chat', () => {
  const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
  const page = read('components/page/agent-sessions/AgentSessionDetailPage/AgentSessionDetailPage.tsx');
  const css = read('components/page/agent-sessions/shared/AgentSessions.module.scss');

  it('uses common/Tabs with a name and the click or Enter path', () => {
    expect(page).toContain("import { Tabs } from '@/components/common/Tabs';");
    expect(page).toContain('ariaLabel="Agent session"');
    expect(page).toContain('activateOnFocus={false}');
    expect(page).not.toContain('role="tab"');
  });

  it('has no border that swaps on the selected tab', () => {
    expect(css).not.toMatch(/\.tabActive/);
    expect(css).not.toMatch(/border-bottom: 2px solid transparent/);
  });
});

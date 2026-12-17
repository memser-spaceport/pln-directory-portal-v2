import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

jest.mock('@/analytics/ai-apps.analytics', () => ({
  useAiAppsAnalytics: () => ({ onManageMenuOpened: jest.fn() }),
}));

const detail = { canManage: true, canDelete: false };
jest.mock('@/services/ai-apps/hooks/useAiApp', () => ({
  useAiApp: () => ({ app: detail, errorKind: null }),
}));

import { AppActionsMenu } from '@/components/page/ai-apps/AiAppsPage/components/AppActionsMenu/AppActionsMenu';
import type { AiApp } from '@/services/ai-apps/ai-apps.service';

const app = {
  uid: 'app-1',
  name: 'Network 360',
  status: 'READY',
  canManage: true,
  canDelete: false,
} as AiApp;

describe('App actions menu for an app admin', () => {
  it('hides Delete app when canDelete is false', async () => {
    const user = userEvent.setup();
    render(
      <AppActionsMenu
        app={app}
        onEdit={jest.fn()}
        onAccess={jest.fn()}
        onDeployment={jest.fn()}
        onLogs={jest.fn()}
        onDelete={jest.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'More actions for Network 360' }));
    const menu = await screen.findByRole('menu');
    expect(menu).toHaveTextContent('Manage access');
    expect(menu).not.toHaveTextContent('Delete app');
  });
});

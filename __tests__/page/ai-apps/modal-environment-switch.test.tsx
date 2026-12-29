import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { EnvironmentSwitch } from '@/components/page/ai-apps/AiAppsPage/components/EnvironmentSwitch/EnvironmentSwitch';

it('keeps the active environment visible and blocks both choices while disabled', () => {
  const onChange = jest.fn();
  const { rerender } = render(
    <EnvironmentSwitch label="Deployment environment" value="prod" disabled onChange={onChange} />,
  );
  const tabs = within(screen.getByRole('tablist', { name: 'Deployment environment' }));
  const production = tabs.getByRole('tab', { name: 'Production', selected: true });
  const preview = tabs.getByRole('tab', { name: 'Preview', selected: false });
  expect(production).toBeDisabled();
  expect(preview).toBeDisabled();
  expect(production.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();

  fireEvent.click(preview);
  expect(onChange).not.toHaveBeenCalled();

  rerender(<EnvironmentSwitch label="Deployment environment" value="prod" disabled={false} onChange={onChange} />);
  fireEvent.click(preview);
  expect(onChange).toHaveBeenCalledWith('preview');
});

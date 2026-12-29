import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import Tabs from '@/components/ui/tabs';

/* LAB-3481: the settings step tabs are the shared Tabs row: one sliding line, tab semantics, the old error state. */
describe('settings step tabs', () => {
  const steps = [
    { name: 'basic', label: 'BASIC' },
    { name: 'skills', label: 'SKILLS', count: 2 },
    { name: 'social', label: 'SOCIAL' },
  ];

  it('is a named tab list with one indicator', () => {
    const { container } = render(<Tabs tabs={steps} activeTab="basic" onTabClick={jest.fn()} />);
    expect(screen.getByRole('tablist', { name: 'Settings sections' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'basic' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'skills 2' })).toHaveAttribute('aria-selected', 'false');
    expect(container.querySelectorAll('[class*="indicator"]')).toHaveLength(1);
  });

  it('selects on a click, and calls onTabClick again for the selected step', () => {
    const onTabClick = jest.fn();
    render(<Tabs tabs={steps} activeTab="basic" onTabClick={onTabClick} />);
    fireEvent.click(screen.getByRole('tab', { name: 'social' }));
    expect(onTabClick).toHaveBeenLastCalledWith('social');
    fireEvent.click(screen.getByRole('tab', { name: 'basic' }));
    expect(onTabClick).toHaveBeenLastCalledWith('basic');
  });

  it('keeps only the selected step in the Tab order, and focus alone does not change the step', () => {
    const onTabClick = jest.fn();
    render(<Tabs tabs={steps} activeTab="basic" onTabClick={onTabClick} />);
    expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    const skills = screen.getByRole('tab', { name: 'skills 2' });
    skills.focus();
    expect(skills).toHaveFocus();
    expect(onTabClick).not.toHaveBeenCalled();
  });

  it('shows a step with an error in red, and a red line under it when selected', () => {
    const { container } = render(
      <Tabs tabs={steps} activeTab="skills" errorInfo={{ skills: true }} onTabClick={jest.fn()} />,
    );
    expect(screen.getByText('skills').className).toMatch(/labelError/);
    expect(container.querySelector('[class*="indicator"]')?.className).toMatch(/indicatorError/);
  });
});

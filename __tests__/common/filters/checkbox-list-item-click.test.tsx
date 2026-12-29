/**
 * LAB-3651: Base UI's checkbox passes a click on the box on to its hidden input, and that click bubbles to the row as
 * well. The row must handle one pick once, wherever it is clicked.
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { CheckboxListItemRepresentation } from '@/components/common/filters/GenericCheckboxList/components/CheckboxListItemRepresentation';

describe('Filter checkbox row clicks (LAB-3651)', () => {
  const renderRow = () => {
    const onClick = jest.fn();
    render(<CheckboxListItemRepresentation label="Engineering" count={3} checked={false} onClick={onClick} />);
    return onClick;
  };

  it('handles a click on the box once', () => {
    const onClick = renderRow();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Engineering' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('handles a click on the label or the count once', () => {
    const onClick = renderRow();

    fireEvent.click(screen.getByText('Engineering'));
    fireEvent.click(screen.getByText('3'));

    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

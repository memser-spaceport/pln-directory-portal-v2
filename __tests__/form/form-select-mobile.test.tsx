import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';

import { MobileFormSelectView } from '@/components/form/FormSelect/components/MobileFormSelectView/MobileFormSelectView';

/** LAB-3816: the phone list opens inside the form it belongs to. Leaving it must not save that form. */
it('Back, Close and Enter in the search do not submit the form', async () => {
  const submit = jest.fn((event: React.FormEvent) => event.preventDefault());
  const toggleOpen = jest.fn();
  function Harness() {
    return (
      <FormProvider {...useForm()}>
        <form onSubmit={submit}>
          <MobileFormSelectView
            name="role"
            backLabel="Team role"
            placeholder="Select a role"
            searchTerm=""
            setSearchTerm={jest.fn()}
            toggleOpen={toggleOpen}
            options={[]}
            renderSelectOption={() => null}
          />
        </form>
      </FormProvider>
    );
  }
  render(<Harness />);

  await userEvent.type(screen.getByPlaceholderText('Select a role'), 'lead{Enter}');
  expect(submit).not.toHaveBeenCalled();

  for (const button of screen.getAllByRole('button')) await userEvent.click(button);

  expect(toggleOpen).toHaveBeenCalledTimes(2);
  expect(submit).not.toHaveBeenCalled();
});

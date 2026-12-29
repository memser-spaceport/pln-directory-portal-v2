import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import FeedbackForm from '@/components/page/aligement-assets/feedback/feedback-form';
import { FeedbackApiError } from '@/services/plaa/feedback/feedback.types';
import { openDialogsInJsdom, pressEscape, discardPrompt } from './__fixtures__/feedback.fixtures';

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngFile(name = 'shot.png', size = 1024) {
  const file = new File([PNG_BYTES], name, { type: 'image/png' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function renderForm(props: Partial<React.ComponentProps<typeof FeedbackForm>> = {}) {
  const onSubmit = jest.fn();
  const onClose = jest.fn();
  render(<FeedbackForm onClose={onClose} onSubmit={onSubmit} isSubmitting={false} {...props} />);
  return { onSubmit, onClose };
}

const typeButton = (label: RegExp) => screen.getByRole('button', { name: label });
const submitButton = () => screen.getByRole('button', { name: /^Submit$/ });

function fillValid() {
  fireEvent.change(screen.getByLabelText(/^Title$/), { target: { value: 'A good clear title' } });
  fireEvent.change(screen.getByLabelText(/Describe the new feature/), {
    target: { value: 'This description is comfortably longer than twenty characters.' },
  });
}

openDialogsInJsdom();

describe('modal behaviour', () => {
  it('opens with focus on the type selector', () => {
    renderForm();
    expect(typeButton(/New feature/)).toHaveFocus();
  });

  it('slides one pill to the type pressed and keeps the toggle buttons (LAB-3481)', () => {
    renderForm();
    const group = screen.getByRole('group', { name: 'Feedback type' });
    const pills = () => group.querySelectorAll('button > .fb-segmented__pill');
    expect(pills()).toHaveLength(1);
    expect(pills()[0].parentElement).toBe(typeButton(/New feature/));
    fireEvent.click(typeButton(/^Bug$/));
    expect(typeButton(/^Bug$/)).toHaveAttribute('aria-pressed', 'true');
    expect(typeButton(/New feature/)).toHaveAttribute('aria-pressed', 'false');
    expect(pills()).toHaveLength(1);
    expect(pills()[0].parentElement).toBe(typeButton(/^Bug$/));
  });

  it('closes on Escape when nothing has been typed', () => {
    const { onClose } = renderForm();
    pressEscape();
    expect(onClose).toHaveBeenCalled();
  });

  it('asks before discarding unsaved text', () => {
    const { onClose } = renderForm();
    fireEvent.change(screen.getByLabelText(/^Title$/), { target: { value: 'half an idea' } });
    pressEscape();

    expect(onClose).not.toHaveBeenCalled();
    expect(discardPrompt()).not.toBeNull();

    fireEvent.click(discardPrompt()!.getByRole('button', { name: 'Discard' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps the draft when the discard prompt is dismissed', () => {
    const { onClose } = renderForm();
    fireEvent.change(screen.getByLabelText(/^Title$/), { target: { value: 'half an idea' } });
    pressEscape();
    fireEvent.click(discardPrompt()!.getByRole('button', { name: 'Cancel' }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Title$/)).toHaveValue('half an idea');
  });
});

describe('required fields', () => {
  it('says what is missing instead of sending an empty form', () => {
    const { onSubmit } = renderForm();
    expect(submitButton()).toBeEnabled();

    fireEvent.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Give your idea a title.')).toBeInTheDocument();
    expect(screen.getByText(/at least 20 characters/)).toBeInTheDocument();
  });

  it('says why a short description is refused', () => {
    const { onSubmit } = renderForm();
    fireEvent.change(screen.getByLabelText(/^Title$/), { target: { value: 'A good clear title' } });
    fireEvent.change(screen.getByLabelText(/Describe the new feature/), { target: { value: 'too short' } });

    fireEvent.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/at least 20 characters/)).toBeInTheDocument();
  });

  it('sends the form once title and description pass', () => {
    const { onSubmit } = renderForm();
    fillValid();

    fireEvent.click(submitButton());

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('rejects a title under 5 characters', () => {
    const { onSubmit } = renderForm();
    fireEvent.change(screen.getByLabelText(/^Title$/), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText(/Describe the new feature/), {
      target: { value: 'This description is comfortably longer than twenty characters.' },
    });

    fireEvent.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/Titles are at least 5 characters/)).toBeInTheDocument();
  });

  it('is locked while the form is being sent', () => {
    renderForm({ isSubmitting: true });
    expect(screen.getByRole('button', { name: /Submit|Sending/ })).toBeDisabled();
  });
});

describe('bug variant', () => {
  it('swaps the description label and shows the privacy note', () => {
    renderForm();
    expect(screen.queryByTestId('fb-bug-privacy-note')).not.toBeInTheDocument();

    fireEvent.click(typeButton(/^Bug$/));

    expect(screen.getByLabelText(/What happened, and what did you expect/)).toBeInTheDocument();
    expect(screen.getByTestId('fb-bug-privacy-note')).toBeInTheDocument();
  });

  it('sends source_path only for bugs', () => {
    const { onSubmit } = renderForm({ sourcePath: '/alignment-asset/activities' });

    fillValid();
    fireEvent.click(submitButton());
    expect(onSubmit.mock.calls[0][0].source_path).toBeUndefined();

    fireEvent.click(typeButton(/^Bug$/));
    fireEvent.click(submitButton());
    expect(onSubmit.mock.calls[1][0].source_path).toBe('/alignment-asset/activities');
  });

  it('marks the type on the submitted values', () => {
    const { onSubmit } = renderForm();
    fireEvent.click(typeButton(/^Improvement$/));
    fireEvent.change(screen.getByLabelText(/^Title$/), { target: { value: 'A good clear title' } });
    fireEvent.change(screen.getByLabelText(/What should change, and where/), {
      target: { value: 'This description is comfortably longer than twenty characters.' },
    });
    fireEvent.click(submitButton());
    expect(onSubmit.mock.calls[0][0].type).toBe('improvement');
  });
});

describe('screenshot rules', () => {
  const fileInput = () => screen.getByLabelText(/Screenshot/) as HTMLInputElement;

  it('rejects a file over 5 MB and attaches nothing', async () => {
    renderForm();
    fireEvent.change(fileInput(), { target: { files: [pngFile('huge.png', 6 * 1024 * 1024)] } });

    expect(await screen.findByRole('alert')).toHaveTextContent(/larger than 5 MB/);
    expect(screen.queryByText('huge.png')).not.toBeInTheDocument();
  });

  it('rejects a type that is not PNG, JPG, or WebP', async () => {
    renderForm();
    const gif = new File([PNG_BYTES], 'animation.gif', { type: 'image/gif' });
    fireEvent.change(fileInput(), { target: { files: [gif] } });

    expect(await screen.findByRole('alert')).toHaveTextContent(/isn't a PNG, JPG, or WebP/);
  });

  it('rejects a fourth file', async () => {
    renderForm();
    fireEvent.change(fileInput(), {
      target: { files: [pngFile('a.png'), pngFile('b.png'), pngFile('c.png'), pngFile('d.png')] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/up to 3 screenshots/);
  });

  it('attaches up to three valid files and allows removing one', async () => {
    renderForm();
    fireEvent.change(fileInput(), { target: { files: [pngFile('a.png'), pngFile('b.png')] } });

    await waitFor(() => expect(screen.getByText('a.png')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.png' }));
    expect(screen.queryByText('a.png')).not.toBeInTheDocument();
    expect(screen.getByText('b.png')).toBeInTheDocument();
  });
});

describe('link validation', () => {
  it('rejects a link that is not https, and says why', () => {
    const { onSubmit } = renderForm();
    fillValid();
    fireEvent.change(screen.getByLabelText(/^Link/), { target: { value: 'http://example.com' } });
    fireEvent.click(submitButton());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Links must start with https://')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Link/), { target: { value: 'https://example.com' } });
    fireEvent.click(submitButton());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('rejects a javascript: link', () => {
    const { onSubmit } = renderForm();
    fillValid();
    fireEvent.change(screen.getByLabelText(/^Link/), { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(submitButton());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('compliance', () => {
  it('tells the member who will see a post, and who will see a screenshot or a bug report', () => {
    const { container } = render(<FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />);
    expect(container).toHaveTextContent(/visible to PLAA members/i);
    expect(container).toHaveTextContent(/only to you and the PLAA team/i);
  });

  it('ships no data attributes besides its test handles', () => {
    const { container } = render(<FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />);
    const dataAttributes = [...container.querySelectorAll('*')]
      .flatMap((element) => element.getAttributeNames())
      .filter((name) => name.startsWith('data-') && name !== 'data-testid');
    expect(dataAttributes).toEqual([]);
  });

  it('uses no banned vocabulary anywhere in the form', () => {
    const { container } = render(<FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />);
    expect(container.textContent).not.toMatch(/\be[a]rn(s|ed|ing)?\b/i);
  });

  it.each([[/New feature/], [/Bug/], [/Improvement/]])('warns against personal data before submitting %s', (type) => {
    renderForm();
    fireEvent.click(typeButton(type));

    const warning = screen.getByTestId('fb-privacy-warning');
    expect(warning).toBeVisible();
    expect(warning).toHaveTextContent(/personal or private/i);
  });

  it('points the description field at the warning, so a screen reader hears it', () => {
    renderForm();
    const description = screen.getByLabelText(/Describe the new feature/);

    expect(description).toHaveAccessibleDescription(/personal or private/i);
  });
});

describe('error surfaces', () => {
  it('explains a rate limit rather than showing a generic failure', () => {
    renderForm({ submitError: new FeedbackApiError('nope', 429) });
    expect(screen.getByText(/today's submission limit/i)).toBeInTheDocument();
  });

  it('shows a generic message for any other failure', () => {
    renderForm({ submitError: new FeedbackApiError('boom', 500) });
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
  });
});

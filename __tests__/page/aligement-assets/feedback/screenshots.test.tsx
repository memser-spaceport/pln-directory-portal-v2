import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import FeedbackForm from '@/components/page/aligement-assets/feedback/feedback-form';
import { stripImageMetadata } from '@/components/page/aligement-assets/feedback/screenshot.utils';

jest.mock('@/components/page/aligement-assets/feedback/screenshot.utils', () => {
  const actual = jest.requireActual('@/components/page/aligement-assets/feedback/screenshot.utils');
  return { ...actual, stripImageMetadata: jest.fn(actual.stripImageMetadata) };
});

const MB = 1024 * 1024;

function sized(name: string, type: string, size: number) {
  const file = new File([new Uint8Array(8)], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('removing metadata from a screenshot', () => {
  let toBlob: jest.Mock;

  beforeEach(() => {
    Object.defineProperty(window, 'createImageBitmap', {
      writable: true,
      configurable: true,
      value: jest.fn().mockResolvedValue({ width: 10, height: 10, close: jest.fn() }),
    });
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ drawImage: jest.fn() } as unknown as CanvasRenderingContext2D);
    toBlob = jest.fn((done: BlobCallback, type?: string) => done(new Blob([new Uint8Array(4)], { type })));
    HTMLCanvasElement.prototype.toBlob = toBlob;
  });

  afterEach(() => jest.mocked(HTMLCanvasElement.prototype.getContext).mockRestore());

  it('keeps a JPEG photo a JPEG, so it does not grow into a much larger PNG', async () => {
    const stripped = await stripImageMetadata(sized('photo.jpg', 'image/jpeg', 3 * MB));

    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', expect.any(Number));
    expect(stripped.type).toBe('image/jpeg');
    expect(stripped.name).toBe('photo.jpg');
  });

  it('keeps a PNG a PNG', async () => {
    const stripped = await stripImageMetadata(sized('shot.png', 'image/png', MB));

    expect(stripped.type).toBe('image/png');
  });
});

describe('a screenshot that is too large after its metadata is removed', () => {
  it('is refused with a message, not sent', async () => {
    (stripImageMetadata as jest.Mock).mockResolvedValueOnce(sized('shot.png', 'image/png', 6 * MB));
    render(<FeedbackForm onClose={jest.fn()} onSubmit={jest.fn()} isSubmitting={false} />);

    fireEvent.change(screen.getByLabelText('Screenshot'), {
      target: { files: [sized('shot.png', 'image/png', 4 * MB)] },
    });

    await waitFor(() => expect(screen.getByText(/shot\.png is larger than 5 MB/)).toBeInTheDocument());
    expect(document.querySelector('.fb-files__name')).not.toBeInTheDocument();
  });
});

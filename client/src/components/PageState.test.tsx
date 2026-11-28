import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState, LoadingState } from './PageState';

describe('PageState', () => {
  it('shows a loader while data arrives', () => {
    render(<LoadingState label="Loading the queue…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading the queue…');
  });

  it('shows a plain error message with a Retry button, never a blank page', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="We could not load the queue." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('We could not load the queue.');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows a friendly empty state with a way forward', async () => {
    const onClear = vi.fn();
    render(
      <EmptyState
        title="Nothing matches"
        message="Try a different search."
        action={<button onClick={onClear}>Clear filters</button>}
      />,
    );

    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

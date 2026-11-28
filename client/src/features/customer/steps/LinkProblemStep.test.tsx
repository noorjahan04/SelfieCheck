import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LinkProblem } from '../customerSlice';
import { LinkProblemStep } from './LinkProblemStep';

describe('LinkProblemStep (F5)', () => {
  it.each([
    ['USED', 'This link has already been used'],
    ['EXPIRED', 'This link has expired'],
    ['UNKNOWN', "This link can't be used"],
  ] as [LinkProblem, string][])('shows a friendly page for a %s link', (problem, title) => {
    render(<LinkProblemStep problem={problem} />);
    expect(screen.getByRole('alert')).toHaveTextContent(title);
  });

  it('never shows technical text', () => {
    render(<LinkProblemStep problem="UNKNOWN" />);
    expect(screen.getByRole('alert')).not.toHaveTextContent(/error|exception|404|410|undefined/i);
  });
});

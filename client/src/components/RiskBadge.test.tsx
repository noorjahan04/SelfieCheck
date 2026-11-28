import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RiskBadge } from './RiskBadge';

describe('RiskBadge', () => {
  it.each([
    ['LOW', 'Low risk · 10'],
    ['MEDIUM', 'Medium risk · 40'],
    ['HIGH', 'High risk · 80'],
  ] as const)('always shows the word and the score, not only a colour (%s)', (level, text) => {
    const score = Number(text.split('· ')[1]);
    render(<RiskBadge level={level} score={score} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('gives screen readers the full meaning', () => {
    render(<RiskBadge level="HIGH" score={80} />);
    expect(screen.getByLabelText('High risk, score 80 out of 100')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import FloatingSelectionToolbar from '../components/FloatingSelectionToolbar';

describe('FloatingSelectionToolbar', () => {
  it('is not visible when selectedCount is 0', () => {
    render(<FloatingSelectionToolbar selectedCount={0} onMarkQuote={vi.fn()} onClear={vi.fn()} />);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });

  it('shows word count when selectedCount >= 1', () => {
    render(<FloatingSelectionToolbar selectedCount={1} onMarkQuote={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByText('1 word selected')).toBeInTheDocument();
  });

  it('pluralises "words" for count > 1', () => {
    render(<FloatingSelectionToolbar selectedCount={3} onMarkQuote={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByText('3 words selected')).toBeInTheDocument();
  });

  it('calls onMarkQuote when Mark as quote is clicked', async () => {
    const user = userEvent.setup();
    const onMarkQuote = vi.fn();
    render(<FloatingSelectionToolbar selectedCount={2} onMarkQuote={onMarkQuote} onClear={vi.fn()} />);

    await user.click(screen.getByText('Mark as quote'));
    expect(onMarkQuote).toHaveBeenCalledTimes(1);
  });

  it('calls onClear when Clear is clicked', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<FloatingSelectionToolbar selectedCount={2} onMarkQuote={vi.fn()} onClear={onClear} />);

    await user.click(screen.getByText('Clear'));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

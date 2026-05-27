import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SpeakerLabel from '../components/transcript/SpeakerLabel';

const colors = { pill: 'bg-violet-500/15 text-violet-500' };

describe('SpeakerLabel', () => {
  let onRename;

  beforeEach(() => {
    onRename = vi.fn();
  });

  it('renders speaker name as a span', () => {
    render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('enters edit mode on double-click', async () => {
    const user = userEvent.setup();
    render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);

    await user.dblClick(screen.getByText('Alice'));

    expect(screen.getByDisplayValue('Alice')).toBeInTheDocument();
  });

  it('calls onRename on blur with new value', async () => {
    const user = userEvent.setup();
    render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);

    await user.dblClick(screen.getByText('Alice'));
    const input = screen.getByDisplayValue('Alice');
    await user.clear(input);
    await user.type(input, 'Bob');
    await user.tab();

    expect(onRename).toHaveBeenCalledWith('Alice', 'Bob');
  });

  it('calls onRename ONCE on Enter (no double-commit from blur)', async () => {
    const user = userEvent.setup();
    render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);

    await user.dblClick(screen.getByText('Alice'));
    const input = screen.getByDisplayValue('Alice');
    await user.clear(input);
    await user.type(input, 'Charlie');
    await user.keyboard('{Enter}');

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onRename).toHaveBeenCalledWith('Alice', 'Charlie');
  });

  it('Escape cancels edit without calling onRename', async () => {
    const user = userEvent.setup();
    render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);

    await user.dblClick(screen.getByText('Alice'));
    const input = screen.getByDisplayValue('Alice');
    await user.clear(input);
    await user.type(input, 'Changed');
    await user.keyboard('{Escape}');

    expect(onRename).not.toHaveBeenCalled();
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('does not call onRename when value is unchanged', async () => {
    const user = userEvent.setup();
    render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);

    await user.dblClick(screen.getByText('Alice'));
    await user.tab(); // blur without change

    expect(onRename).not.toHaveBeenCalled();
  });

  it('syncs displayed name when speaker prop changes', () => {
    const { rerender } = render(<SpeakerLabel speaker="Alice" colors={colors} onRename={onRename} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();

    rerender(<SpeakerLabel speaker="Bob" colors={colors} onRename={onRename} />);
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });
});

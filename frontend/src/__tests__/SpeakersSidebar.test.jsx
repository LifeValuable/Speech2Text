import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SpeakersSidebar from '../components/editor/SpeakersSidebar';

const defaultProps = {
  speakers: ['SPEAKER_0', 'SPEAKER_1'],
  speakerNames: { SPEAKER_0: 'Alice', SPEAKER_1: 'Bob' },
  speakerColorMap: { SPEAKER_0: 0, SPEAKER_1: 1 },
  onRenameCommit: vi.fn(),
  onMerge: vi.fn(),
};

describe('SpeakersSidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders speaker names from speakerNames prop', () => {
    render(<SpeakersSidebar {...defaultProps} />);
    expect(screen.getByDisplayValue('Alice')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Bob')).toBeInTheDocument();
  });

  it('updates local input on typing without calling onRenameCommit', async () => {
    const user = userEvent.setup();
    render(<SpeakersSidebar {...defaultProps} />);

    const input = screen.getByDisplayValue('Alice');
    await user.clear(input);
    await user.type(input, 'Charlie');

    expect(screen.getByDisplayValue('Charlie')).toBeInTheDocument();
    expect(defaultProps.onRenameCommit).not.toHaveBeenCalled();
  });

  it('calls onRenameCommit exactly once on blur', async () => {
    const user = userEvent.setup();
    render(<SpeakersSidebar {...defaultProps} />);

    const input = screen.getByDisplayValue('Alice');
    await user.clear(input);
    await user.type(input, 'Charlie');
    await user.tab(); // blur

    expect(defaultProps.onRenameCommit).toHaveBeenCalledTimes(1);
    expect(defaultProps.onRenameCommit).toHaveBeenCalledWith('SPEAKER_0', 'Charlie');
  });

  it('calls onRenameCommit exactly ONCE on Enter (no double-commit from blur)', async () => {
    const user = userEvent.setup();
    render(<SpeakersSidebar {...defaultProps} />);

    const input = screen.getByDisplayValue('Alice');
    await user.clear(input);
    await user.type(input, 'Dave');
    await user.keyboard('{Enter}');

    // Must be called only once despite blur being triggered by Enter
    expect(defaultProps.onRenameCommit).toHaveBeenCalledTimes(1);
    expect(defaultProps.onRenameCommit).toHaveBeenCalledWith('SPEAKER_0', 'Dave');
  });

  it('syncs local names when speakerNames prop changes (simulates undo)', () => {
    const { rerender } = render(<SpeakersSidebar {...defaultProps} />);
    expect(screen.getByDisplayValue('Alice')).toBeInTheDocument();

    // Simulate undo reverting to original name
    rerender(
      <SpeakersSidebar
        {...defaultProps}
        speakerNames={{ SPEAKER_0: 'SPEAKER_0', SPEAKER_1: 'Bob' }}
      />
    );

    expect(screen.getByDisplayValue('SPEAKER_0')).toBeInTheDocument();
  });

  it('shows merge dropdown when merge button is clicked', async () => {
    const user = userEvent.setup();
    render(<SpeakersSidebar {...defaultProps} />);

    // Hover to reveal the merge button (group-hover in Tailwind — we fire manually)
    const mergeButtons = screen.getAllByTitle('Объединить с другим спикером');
    await user.click(mergeButtons[0]);

    expect(screen.getByText('Объединить с:')).toBeInTheDocument();
    expect(screen.getByText('→ Bob')).toBeInTheDocument();
  });

  it('calls onMerge when a target speaker is selected in dropdown', async () => {
    const user = userEvent.setup();
    render(<SpeakersSidebar {...defaultProps} />);

    const mergeButtons = screen.getAllByTitle('Объединить с другим спикером');
    await user.click(mergeButtons[0]);
    await user.click(screen.getByText('→ Bob'));

    expect(defaultProps.onMerge).toHaveBeenCalledWith('SPEAKER_0', 'SPEAKER_1');
  });

  it('hides merge button when only one speaker', () => {
    render(
      <SpeakersSidebar
        {...defaultProps}
        speakers={['SPEAKER_0']}
        speakerNames={{ SPEAKER_0: 'Alice' }}
      />
    );
    expect(screen.queryByTitle('Объединить с другим спикером')).not.toBeInTheDocument();
  });
});

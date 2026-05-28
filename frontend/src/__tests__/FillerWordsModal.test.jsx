import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import FillerWordsModal from '../components/FillerWordsModal';

const makeFillers = (words) => {
  const result = {};
  words.forEach(w => {
    result[w] = [{ pi: 0, wi: 0 }];
  });
  return result;
};

describe('FillerWordsModal', () => {
  let onClose, onApply, findFillers;

  beforeEach(() => {
    onClose = vi.fn();
    onApply = vi.fn();
    findFillers = vi.fn().mockReturnValue(makeFillers(['um', 'uh']));
  });

  it('does not render when isOpen=false', () => {
    render(<FillerWordsModal isOpen={false} onClose={onClose} onApply={onApply} findFillers={findFillers} />);
    expect(screen.queryByText('Удаление слов-паразитов')).not.toBeInTheDocument();
  });

  it('renders filler words when isOpen=true', () => {
    render(<FillerWordsModal isOpen={true} onClose={onClose} onApply={onApply} findFillers={findFillers} />);
    expect(screen.getByText('"um"')).toBeInTheDocument();
    expect(screen.getByText('"uh"')).toBeInTheDocument();
  });

  it('shows "no filler words" message when none found', () => {
    findFillers.mockReturnValue({});
    render(<FillerWordsModal isOpen={true} onClose={onClose} onApply={onApply} findFillers={findFillers} />);
    expect(screen.getByText(/Слова-паразиты не обнаружены/i)).toBeInTheDocument();
  });

  it('calls onApply with selected keys when Apply is clicked', async () => {
    const user = userEvent.setup();
    render(<FillerWordsModal isOpen={true} onClose={onClose} onApply={onApply} findFillers={findFillers} />);

    await user.click(screen.getByText(/Применить/));

    expect(onApply).toHaveBeenCalledTimes(1);
    const called = onApply.mock.calls[0][0];
    expect(called).toContain('um');
    expect(called).toContain('uh');
  });

  it('unchecking a word removes it from the apply list', async () => {
    const user = userEvent.setup();
    render(<FillerWordsModal isOpen={true} onClose={onClose} onApply={onApply} findFillers={findFillers} />);

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]); // uncheck "um"
    await user.click(screen.getByText(/Применить/));

    const called = onApply.mock.calls[0][0];
    expect(called).not.toContain('um');
    expect(called).toContain('uh');
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    render(<FillerWordsModal isOpen={true} onClose={onClose} onApply={onApply} findFillers={findFillers} />);

    await user.click(screen.getByText('Отмена'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Apply button is disabled when all words are unchecked', async () => {
    const user = userEvent.setup();
    render(<FillerWordsModal isOpen={true} onClose={onClose} onApply={onApply} findFillers={findFillers} />);

    const checkboxes = screen.getAllByRole('checkbox');
    for (const cb of checkboxes) await user.click(cb);

    const applyBtn = screen.getByRole('button', { name: /Применить/ });
    expect(applyBtn).toBeDisabled();
  });
});

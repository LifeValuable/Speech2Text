import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SearchPanel from '../components/SearchPanel';

const defaultProps = {
  isOpen: true,
  showReplace: false,
  query: '',
  onQueryChange: vi.fn(),
  replaceQuery: '',
  onReplaceQueryChange: vi.fn(),
  matchCase: false,
  onMatchCaseChange: vi.fn(),
  wholeWord: false,
  onWholeWordChange: vi.fn(),
  matchCount: 0,
  currentIndex: 0,
  onClose: vi.fn(),
  onNext: vi.fn(),
  onPrev: vi.fn(),
  onReplace: vi.fn(),
  onReplaceAll: vi.fn(),
  onToggleReplace: vi.fn(),
};

describe('SearchPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders search input when isOpen=true', () => {
    render(<SearchPanel {...defaultProps} />);
    expect(screen.getByPlaceholderText('Поиск…')).toBeInTheDocument();
  });

  it('does not render when isOpen=false', () => {
    render(<SearchPanel {...defaultProps} isOpen={false} />);
    expect(screen.queryByPlaceholderText('Поиск…')).not.toBeInTheDocument();
  });

  it('calls onQueryChange when typing in search input', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    render(<SearchPanel {...defaultProps} onQueryChange={onQueryChange} />);

    await user.type(screen.getByPlaceholderText('Поиск…'), 'hello');
    expect(onQueryChange).toHaveBeenCalled();
  });

  it('calls onClose when Close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<SearchPanel {...defaultProps} onClose={onClose} />);

    await user.click(screen.getByTitle('Закрыть'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows match count when query is non-empty', () => {
    render(<SearchPanel {...defaultProps} query="hello" matchCount={3} currentIndex={1} />);
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
  });

  it('shows "No results" when query is set but matchCount is 0', () => {
    render(<SearchPanel {...defaultProps} query="zzz" matchCount={0} />);
    expect(screen.getByText('Нет результатов')).toBeInTheDocument();
  });

  it('calls onNext when Next match button clicked', async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();
    render(<SearchPanel {...defaultProps} query="x" matchCount={2} onNext={onNext} />);

    await user.click(screen.getByTitle('Следующее совпадение'));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('calls onPrev when Previous match button clicked', async () => {
    const user = userEvent.setup();
    const onPrev = vi.fn();
    render(<SearchPanel {...defaultProps} query="x" matchCount={2} onPrev={onPrev} />);

    await user.click(screen.getByTitle('Предыдущее совпадение'));
    expect(onPrev).toHaveBeenCalledTimes(1);
  });

  it('shows replace input when showReplace=true', () => {
    render(<SearchPanel {...defaultProps} showReplace={true} />);
    expect(screen.getByPlaceholderText('Заменить на…')).toBeInTheDocument();
  });

  it('calls onToggleReplace when toggle button clicked', async () => {
    const user = userEvent.setup();
    const onToggleReplace = vi.fn();
    render(<SearchPanel {...defaultProps} onToggleReplace={onToggleReplace} />);

    await user.click(screen.getByTitle('Показать/скрыть замену'));
    expect(onToggleReplace).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on Escape key', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<SearchPanel {...defaultProps} onClose={onClose} />);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

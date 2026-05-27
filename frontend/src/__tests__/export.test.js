import { describe, it, expect } from 'vitest';
import { exportTxt, exportSrt, exportVtt, exportJson, toSrtTime, formatTime } from '../utils/export';

const makeParagraph = (speaker, words, start = 0, end = 5) => ({
  speaker,
  start,
  end,
  words: words.map((w, i) => ({ word: w, start: start + i, end: start + i + 0.9 })),
});

const makeParagraphWithDeleted = (speaker, words, start = 0, end = 5) => ({
  speaker,
  start,
  end,
  words: words.map((w, i) => ({
    word: w,
    start: start + i,
    end: start + i + 0.9,
    deleted: w === 'um' || w === 'uh',
  })),
});

describe('formatTime', () => {
  it('formats seconds to M:SS', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(3600)).toBe('60:00');
  });
});

describe('toSrtTime', () => {
  it('formats seconds to HH:MM:SS,ms', () => {
    expect(toSrtTime(0)).toBe('00:00:00,000');
    expect(toSrtTime(3661.5)).toBe('01:01:01,500');
  });
});

describe('exportTxt', () => {
  it('joins words with spaces and includes speaker + timestamp', () => {
    const p = makeParagraph('Alice', ['hello', 'world'], 0, 5);
    const result = exportTxt([p]);
    expect(result).toContain('[Alice]');
    expect(result).toContain('hello world');
    expect(result).toContain('0:00');
  });

  it('filters out deleted (filler) words', () => {
    const p = makeParagraphWithDeleted('Alice', ['um', 'hello', 'uh', 'world'], 0, 4);
    const result = exportTxt([p]);
    expect(result).not.toContain('um');
    expect(result).not.toContain('uh');
    expect(result).toContain('hello world');
  });

  it('separates paragraphs with blank lines', () => {
    const p1 = makeParagraph('Alice', ['one'], 0, 2);
    const p2 = makeParagraph('Bob', ['two'], 2, 4);
    const result = exportTxt([p1, p2]);
    expect(result.split('\n\n')).toHaveLength(2);
  });
});

describe('exportSrt', () => {
  it('produces numbered SRT entries with correct time codes', () => {
    const p = makeParagraph('Alice', ['hello'], 0, 1);
    const result = exportSrt([p]);
    expect(result).toContain('1\n');
    expect(result).toContain('00:00:00,000 --> 00:00:01,000');
    expect(result).toContain('hello');
  });

  it('filters deleted words', () => {
    const p = makeParagraphWithDeleted('Bob', ['um', 'hi'], 0, 2);
    const result = exportSrt([p]);
    expect(result).not.toContain('um');
    expect(result).toContain('hi');
  });
});

describe('exportVtt', () => {
  it('starts with WEBVTT header', () => {
    const result = exportVtt([]);
    expect(result.startsWith('WEBVTT')).toBe(true);
  });

  it('uses dot instead of comma in timestamps', () => {
    const p = makeParagraph('Alice', ['test'], 0, 1);
    const result = exportVtt([p]);
    expect(result).toContain('00:00:00.000');
  });
});

describe('exportJson', () => {
  it('returns valid JSON with speakers and paragraphs', () => {
    const p = makeParagraph('Alice', ['hi'], 0, 1);
    const result = exportJson(['Alice'], [p]);
    const parsed = JSON.parse(result);
    expect(parsed.speakers).toEqual(['Alice']);
    expect(parsed.paragraphs).toHaveLength(1);
  });
});

import { describe, it, expect } from 'vitest';
import { toSrtTime, toVttTime, formatTime, exportTxt, exportSrt, exportVtt, exportJson } from './export';

const words = (texts) => texts.map((word, i) => ({ word, start: i, end: i + 0.9, confidence: 1 }));

const paragraphs = [
  { speaker: 'Speaker A', start: 0, end: 5.5, words: words(['Hello', 'world.']) },
  { speaker: 'Speaker B', start: 6, end: 10, words: words(['How', 'are', 'you?']) },
];

describe('toSrtTime', () => {
  it('formats zero', () => expect(toSrtTime(0)).toBe('00:00:00,000'));
  it('formats seconds', () => expect(toSrtTime(65.5)).toBe('00:01:05,500'));
  it('formats hours', () => expect(toSrtTime(3661.25)).toBe('01:01:01,250'));
});

describe('toVttTime', () => {
  it('uses dot instead of comma', () => expect(toVttTime(65.5)).toBe('00:01:05.500'));
});

describe('formatTime', () => {
  it('formats under a minute', () => expect(formatTime(45)).toBe('0:45'));
  it('pads seconds', () => expect(formatTime(61)).toBe('1:01'));
  it('handles zero', () => expect(formatTime(0)).toBe('0:00'));
});

describe('exportTxt', () => {
  it('produces speaker-labelled paragraphs', () => {
    const result = exportTxt(paragraphs);
    expect(result).toContain('[Speaker A]');
    expect(result).toContain('Hello world.');
    expect(result).toContain('[Speaker B]');
    expect(result).toContain('How are you?');
  });
});

describe('exportSrt', () => {
  it('starts with index 1', () => expect(exportSrt(paragraphs)).toMatch(/^1\n/));
  it('contains timestamps', () => expect(exportSrt(paragraphs)).toContain('-->'));
  it('numbers blocks sequentially', () => {
    const result = exportSrt(paragraphs);
    expect(result).toContain('\n2\n');
  });
});

describe('exportVtt', () => {
  it('starts with WEBVTT header', () => expect(exportVtt(paragraphs)).toMatch(/^WEBVTT/));
  it('uses <v Speaker> syntax', () => expect(exportVtt(paragraphs)).toContain('<v Speaker A>'));
  it('uses dot separator in timestamps', () => expect(exportVtt(paragraphs)).toContain('00:00:00.000'));
});

describe('exportJson', () => {
  it('is valid JSON', () => {
    const result = exportJson(['Speaker A', 'Speaker B'], paragraphs);
    expect(() => JSON.parse(result)).not.toThrow();
  });
  it('includes speakers array', () => {
    const parsed = JSON.parse(exportJson(['Speaker A', 'Speaker B'], paragraphs));
    expect(parsed.speakers).toEqual(['Speaker A', 'Speaker B']);
  });
  it('includes paragraphs', () => {
    const parsed = JSON.parse(exportJson(['Speaker A'], paragraphs));
    expect(parsed.paragraphs).toHaveLength(2);
  });
});

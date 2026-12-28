import {it, expect, describe} from 'vitest';
import {makePreview} from '../src/requests/make-preview.js';

describe('makePreview', () => {
  it('puts a short text on one line', () => {
    expect(makePreview('Hello,\n\nwe need a room.')).toBe('Hello, we need a room.');
  });

  it('cuts a long text between words', () => {
    expect(makePreview('word '.repeat(60))).toMatch(/^(word )+word…$/);
  });
});

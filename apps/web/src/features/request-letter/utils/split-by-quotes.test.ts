import {it, expect, describe} from 'vitest';
import {splitByQuotes} from './split-by-quotes';

const show = (body: string, quotes: string[]) =>
  splitByQuotes(body, quotes)
    .map(({text, isQuoted}) => (isQuoted ? `[${text}]` : text))
    .join('');

describe('splitByQuotes', () => {
  it.each([
    ['no quotes', [], 'about 80 of us in May'],
    ['quotes in any order', ['May', 'about 80'], '[about 80] of us in [May]'],
    ['overlapping quotes', ['80 of us', 'about 80'], '[about 80 of us] in May'],
    ['a quote inside another', ['about 80 of us', '80'], '[about 80 of us] in May'],
    ['a quote that is missing or empty', ['June', ''], 'about 80 of us in May'],
  ])('handles %s', (_case, quotes, expected) => {
    expect(show('about 80 of us in May', quotes)).toBe(expected);
  });
});

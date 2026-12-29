import {it, expect, describe} from 'vitest';
import {findUnknownAmounts} from '../src/agent/find-unknown-amounts.js';

const known =
  'Total: €2,400.00. Charities receive 15% off. A charge of 40 euros applies. 90 seats.';

describe('findUnknownAmounts', () => {
  it.each([
    'The total is €2,400.',
    'Der Gesamtpreis beträgt 2.400,00 €.',
    'You get 15 % off, and a cake costs EUR 40.',
    'We have 90 seats on 19 May 2027.',
    'It costs €2.4k.',
  ])('accepts %s', (message) => {
    expect(findUnknownAmounts(message, known)).toEqual([]);
  });

  it.each([
    ['You get 90% off.', ['90%']],
    ['Sie erhalten 90 Prozent Rabatt.', ['90 Prozent']],
    ['Only €240 in total.', ['€240']],
    ['Your budget of 12k euros is fine.', ['12k euros']],
  ])('catches the invented amount in %s', (message, expected) => {
    expect(findUnknownAmounts(message, known)).toEqual(expected);
  });
});

import type {PriceInput} from '../src/hotel/types.js';

import {it, expect, describe} from 'vitest';
import {HotelError} from '../src/hotel/hotel-error.js';
import {calculatePrice} from '../src/hotel/calculate-price.js';
import {rooms, cateringPackages} from '../src/database/seed-data.js';

const base: PriceInput = {
  roomIds: ['mill-room'],
  startDate: '2027-05-19',
  endDate: '2027-05-20',
  isCharity: false,
  catering: [],
};

const price = (change: Partial<PriceInput>) =>
  calculatePrice({...base, ...change}, rooms, cateringPackages);

describe('calculatePrice', () => {
  it('adds rooms per day and catering per person and serving', () => {
    const {lines, totalCents} = price({
      catering: [{packageId: 'day-delegate', people: 80, servings: 2}],
    });

    expect(lines.map(({amountCents}) => amountCents)).toEqual([270_000, 768_000]);
    expect(totalCents).toBe(1_038_000);
  });

  it('takes 10% off room hire from the third day, and nothing off catering', () => {
    const {totalCents} = price({
      endDate: '2027-05-21',
      catering: [{packageId: 'coffee-break', people: 10, servings: 1}],
    });

    expect(totalCents).toBe(405_000 - 40_500 + 9_500);
  });

  it('gives a charity 15%, not combined with the long booking discount', () => {
    expect(price({endDate: '2027-05-21', isCharity: true}).totalCents).toBe(405_000 - 60_750);
  });

  it('charges a room once when it is listed twice', () => {
    expect(price({roomIds: ['library', 'library']}).totalCents).toBe(130_000);
  });

  it.each([
    ['an unknown room', {roomIds: ['ballroom']}],
    ['an unknown package', {catering: [{packageId: 'caviar', people: 1, servings: 1}]}],
    ['dates in the wrong order', {endDate: '2027-05-18'}],
  ])('refuses %s', (_case, change) => {
    expect(() => price(change)).toThrow(HotelError);
  });
});

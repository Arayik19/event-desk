import type {INestApplication} from '@nestjs/common';

import {it, expect, describe, afterAll, beforeAll} from 'vitest';
import {startApp} from './start-app.js';
import {HotelService} from '../src/hotel/hotel.service.js';

let app: INestApplication;
let hotel: HotelService;

beforeAll(async () => {
  ({app} = await startApp());
  hotel = app.get(HotelService);
});

afterAll(() => app?.close());

describe('searchPolicies', () => {
  it.each([
    ['wheelchair step-free access', 'Step-free access'],
    ['charity discount', 'Discounts'],
    ['vegan and gluten-free meals', 'Dietary needs'],
    ['cancel the event', 'Cancellation'],
    ['band music until midnight', 'Hours and noise'],
  ])('puts the right policy first for “%s”', async (query, title) => {
    expect((await hotel.searchPolicies(query))[0]?.title).toBe(title);
  });

  it.each(['helicopter', 'the', "'; drop table policies; --"])('survives “%s”', async (query) => {
    await expect(hotel.searchPolicies(query)).resolves.toEqual([]);
  });
});

describe('checkAvailability', () => {
  it.each([
    ['the day before a booking', '2027-06-07', '2027-06-07', true],
    ['the first day of a booking', '2027-06-08', '2027-06-08', false],
    ['the last day of a booking', '2027-06-10', '2027-06-12', false],
    ['the day after a booking', '2027-06-11', '2027-06-11', true],
  ])('knows if the Orangery is free on %s', async (_case, start, end, free) => {
    const rooms = await hotel.checkAvailability(start, end, 100, 'theatre');

    expect(rooms.find(({id}) => id === 'orangery')?.free).toBe(free);
  });
});

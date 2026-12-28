import type {Price} from '@event-desk/shared';
import type {Room, PriceInput, CateringPackage} from './types.js';

import {HotelError} from './hotel-error.js';
import {countDays, formatEuros} from './format.js';

const LONG_STAY_DAYS = 3;
const LONG_STAY_PERCENT = 10;
const CHARITY_PERCENT = 15;

/** The only place where a price is worked out. Follows the "Discounts" policy in the seed data. */
export function calculatePrice(
  input: PriceInput,
  rooms: Room[],
  packages: CateringPackage[],
): Price {
  const {roomIds, startDate, endDate, catering, isCharity} = input;
  const days = countDays(startDate, endDate);

  if (days < 1) throw new HotelError('The end date is before the start date.');

  const roomLines = [...new Set(roomIds)].map((id) => {
    const room = pick(rooms, id, 'room');

    return {
      label: room.name,
      detail: `${days} ${days === 1 ? 'day' : 'days'} at ${formatEuros(room.dayRateCents)}`,
      amountCents: room.dayRateCents * days,
    };
  });

  const cateringLines = catering.map(({people, servings, packageId}) => {
    const item = pick(packages, packageId, 'catering package');

    return {
      label: item.name,
      detail: `${people} people × ${servings} at ${formatEuros(item.personRateCents)}`,
      amountCents: item.personRateCents * people * servings,
    };
  });

  const lines = [...roomLines, ...discountLines(sum(roomLines), days, isCharity), ...cateringLines];

  return {startDate, endDate, lines, totalCents: sum(lines)};
}

/** Discounts cannot be combined, so the customer gets the larger one. Catering is never reduced. */
function discountLines(roomCents: number, days: number, isCharity: boolean) {
  const percent = isCharity ? CHARITY_PERCENT : days >= LONG_STAY_DAYS ? LONG_STAY_PERCENT : 0;

  if (percent === 0 || roomCents === 0) return [];

  return [
    {
      label: isCharity ? 'Charity discount' : 'Long booking discount',
      detail: `${percent}% off room hire`,
      amountCents: -Math.round((roomCents * percent) / 100),
    },
  ];
}

function sum(lines: {amountCents: number}[]) {
  return lines.reduce((total, line) => total + line.amountCents, 0);
}

function pick<T extends {id: string}>(items: T[], id: string, what: string): T {
  const item = items.find((candidate) => candidate.id === id);

  if (!item) {
    const known = items.map((candidate) => candidate.id).join(', ');

    throw new HotelError(`There is no ${what} "${id}". Choose from: ${known}.`);
  }

  return item;
}

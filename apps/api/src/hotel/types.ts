import type {rooms, cateringPackages} from '../database/schema.js';

export type Room = typeof rooms.$inferSelect;
export type CateringPackage = typeof cateringPackages.$inferSelect;
export type Layout = 'theatre' | 'classroom' | 'banquet';

export type PriceInput = {
  roomIds: string[];
  startDate: string;
  endDate: string;
  isCharity: boolean;
  catering: {packageId: string; people: number; servings: number}[];
};

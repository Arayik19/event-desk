import {z} from 'zod';

/** Trimmed text. PostgreSQL cannot store the NUL character, so it is rejected here. */
export function text(min: number, max: number) {
  return z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !value.includes('\0'), 'Contains a character that cannot be saved');
}

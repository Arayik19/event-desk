import {z} from 'zod';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {draftSchema, runStepSchema} from '@event-desk/shared';

/** Real runs on the sample requests, kept in the repo so visitors can watch them for free. */
export const SAVED_RUNS_FILE = fileURLToPath(new URL('../../saved-runs.json', import.meta.url));

export const savedRunSchema = z.object({
  requestId: z.uuid(),
  model: z.string(),
  costMicros: z.int(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  steps: runStepSchema.array(),
  draft: draftSchema,
});

export type SavedRun = z.infer<typeof savedRunSchema>;

export function loadSavedRuns(): SavedRun[] {
  return savedRunSchema.array().parse(JSON.parse(readFileSync(SAVED_RUNS_FILE, 'utf8')));
}

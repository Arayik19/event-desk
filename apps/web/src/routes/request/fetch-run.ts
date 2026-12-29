import type {AgentRun} from '@event-desk/shared';

import {z} from 'zod';
import {agentRunSchema} from '@event-desk/shared';
import {callApi} from '@/utils/call-api';

/** The run named in the address, or null when there is none or it is not known. */
export async function fetchRun(requestId: string, runId: unknown): Promise<AgentRun | null> {
  const id = z.uuid().safeParse(runId);

  if (!id.success) return null;

  const response = await callApi(`/requests/${requestId}/runs/${id.data}`);

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The API answered ${response.status}`);

  return agentRunSchema.parse(await response.json());
}

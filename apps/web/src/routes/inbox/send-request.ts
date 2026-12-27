'use server';

import type {ComposeState} from '@/features/compose';

import {z} from 'zod';
import {redirect} from 'next/navigation';
import {eventRequestSchema, newEventRequestSchema} from '@event-desk/shared';
import {callApi} from '@/utils/call-api';

const FAILED = 'The booking desk did not answer, so nothing was sent. Try again in a few seconds.';

export async function sendRequest(_previous: ComposeState, form: FormData): Promise<ComposeState> {
  const field = (name: string) => String(form.get(name) ?? '');
  const values = {
    senderName: field('senderName'),
    subject: field('subject'),
    // Browsers send line breaks as two characters; count and store them as one.
    body: field('body').replaceAll('\r\n', '\n'),
  };
  const parsed = newEventRequestSchema.safeParse(values);

  if (!parsed.success) {
    return {values, errors: z.flattenError(parsed.error).fieldErrors};
  }

  let id: string;

  try {
    const response = await callApi('/requests', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(parsed.data),
    });

    if (!response.ok) return {values, failure: FAILED};

    id = eventRequestSchema.parse(await response.json()).id;
  } catch {
    return {values, failure: FAILED};
  }

  redirect(`/requests/${id}`);
}

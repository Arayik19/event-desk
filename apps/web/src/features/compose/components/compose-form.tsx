'use client';

import type {ComposeState} from '../types';

import {useActionState} from 'react';
import {TextField} from './text-field';
import {FIELD_HELP, EMPTY_STATE} from '../constants';

type ComposeFormProps = {
  action: (previous: ComposeState, form: FormData) => Promise<ComposeState>;
};

export function ComposeForm({action}: ComposeFormProps) {
  const [{values, errors, failure}, submit, isPending] = useActionState(action, EMPTY_STATE);

  return (
    <section aria-labelledby="compose-heading">
      <h2 id="compose-heading" className="mb-3 font-display text-2xl font-semibold">
        Write your own
      </h2>

      <form action={submit} className="space-y-5 rounded-lg border border-rule bg-sheet p-5 sm:p-6">
        <TextField
          label="From"
          maxLength={80}
          name="senderName"
          defaultValue={values.senderName}
          error={errors?.senderName && FIELD_HELP.senderName}
        />

        <TextField
          name="subject"
          label="Subject"
          maxLength={120}
          defaultValue={values.subject}
          error={errors?.subject && FIELD_HELP.subject}
        />

        <TextField
          rows={8}
          name="body"
          maxLength={2000}
          label="What do you need?"
          defaultValue={values.body}
          error={errors?.body && FIELD_HELP.body}
        />

        <p className="text-sm text-soft">
          Please make the details up. Anyone with the link to your request can read it.
        </p>

        {failure ? (
          <p role="alert" className="text-alert">
            {failure}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-md bg-action px-5 py-3 font-semibold text-on-action disabled:opacity-60"
        >
          {isPending ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </section>
  );
}

'use client';

import {useTransition} from 'react';

type ErrorNoticeProps = {retry: () => void};

export function ErrorNotice({retry}: ErrorNoticeProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <section className="max-w-prose py-16">
      <h1 className="font-display text-3xl font-semibold">The booking desk is not answering</h1>

      <p className="mt-3 text-soft">
        The server may still be waking up. Wait a few seconds, then try again.
      </p>

      <button
        type="button"
        disabled={isPending}
        className="mt-6 rounded-md bg-action px-5 py-2.5 font-semibold text-on-action disabled:opacity-60"
        onClick={() => startTransition(retry)}
      >
        {isPending ? 'Trying…' : 'Try again'}
      </button>
    </section>
  );
}

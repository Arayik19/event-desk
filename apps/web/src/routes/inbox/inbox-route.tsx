import {connection} from 'next/server';
import {sendRequest} from './send-request';
import {RequestList} from '@/features/inbox';
import {fetchSamples} from './fetch-samples';
import {ComposeForm} from '@/features/compose';

export async function InboxRoute() {
  // Read the inbox on every visit, not once at build time.
  await connection();

  const samples = await fetchSamples();

  return (
    <>
      <header className="max-w-2xl py-10 sm:py-14">
        <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
          Six event requests are waiting at the Larkmoor Hotel
        </h1>

        <p className="mt-4 text-lg text-soft">
          Open one to read it, or write your own. The hotel and everyone in it are invented.
        </p>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-[1.4fr_1fr]">
        <RequestList requests={samples} />

        <ComposeForm action={sendRequest} />
      </div>
    </>
  );
}

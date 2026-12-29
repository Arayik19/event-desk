import Link from 'next/link';
import {fetchRun} from './fetch-run';
import {fetchRequest} from './fetch-request';
import {fetchLatestRun} from './fetch-latest-run';
import {RequestWorkspace} from './request-workspace';

export async function RequestRoute({params, searchParams}: PageProps<'/requests/[id]'>) {
  const request = await fetchRequest((await params).id);
  const {run: runId} = await searchParams;
  const run = (await fetchRun(request.id, runId)) ?? (await fetchLatestRun(request.id));

  return (
    <div className="py-10">
      <Link href="/" className="font-semibold text-action underline-offset-4 hover:underline">
        Back to the inbox
      </Link>

      <RequestWorkspace key={request.id} initialRun={run} request={request} />
    </div>
  );
}

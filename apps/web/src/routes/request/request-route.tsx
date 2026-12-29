import Link from 'next/link';
import {fetchRequest} from './fetch-request';
import {fetchLatestRun} from './fetch-latest-run';
import {RequestWorkspace} from './request-workspace';

export async function RequestRoute({params}: PageProps<'/requests/[id]'>) {
  const request = await fetchRequest((await params).id);
  const run = await fetchLatestRun(request.id);

  return (
    <div className="py-10">
      <Link href="/" className="font-semibold text-action underline-offset-4 hover:underline">
        Back to the inbox
      </Link>

      <RequestWorkspace key={request.id} initialRun={run} request={request} />
    </div>
  );
}

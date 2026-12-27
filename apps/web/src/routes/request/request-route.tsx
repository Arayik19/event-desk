import Link from 'next/link';
import {fetchRequest} from './fetch-request';
import {RequestLetter} from '@/features/request-letter';

export async function RequestRoute({params}: PageProps<'/requests/[id]'>) {
  const request = await fetchRequest((await params).id);

  return (
    <div className="py-10">
      <Link href="/" className="font-semibold text-action underline-offset-4 hover:underline">
        Back to the inbox
      </Link>

      <RequestLetter request={request} />
    </div>
  );
}

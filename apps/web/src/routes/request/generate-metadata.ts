import type {Metadata} from 'next';

import {fetchRequest} from './fetch-request';

export async function generateMetadata({params}: PageProps<'/requests/[id]'>): Promise<Metadata> {
  const {subject} = await fetchRequest((await params).id);

  return {title: subject, robots: {index: false}};
}

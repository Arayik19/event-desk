import {callApi} from '@/utils/call-api';

const RUN_TIMEOUT_MS = 290_000;

export const maxDuration = 300;

/** Passes the agent's progress on to the browser as it arrives. */
export async function POST(_request: Request, {params}: RouteContext<'/api/requests/[id]/runs'>) {
  const id = encodeURIComponent((await params).id);

  try {
    const response = await callApi(`/requests/${id}/runs`, {
      method: 'POST',
      signal: AbortSignal.timeout(RUN_TIMEOUT_MS),
    });

    return new Response(response.body, {
      status: response.status,
      headers: {
        'content-type': response.headers.get('content-type') ?? 'application/json',
        'cache-control': 'no-store',
      },
    });
  } catch {
    return Response.json({message: 'The booking desk did not answer.'}, {status: 502});
  }
}

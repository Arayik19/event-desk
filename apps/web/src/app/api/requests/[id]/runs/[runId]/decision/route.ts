import {callApi} from '@/utils/call-api';

export async function POST(
  request: Request,
  {params}: RouteContext<'/api/requests/[id]/runs/[runId]/decision'>,
) {
  const {id, runId} = await params;
  const path = `/requests/${encodeURIComponent(id)}/runs/${encodeURIComponent(runId)}/decision`;

  try {
    const response = await callApi(path, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: await request.text(),
    });

    return Response.json(await response.json(), {status: response.status});
  } catch {
    return Response.json({message: 'The booking desk did not answer.'}, {status: 502});
  }
}

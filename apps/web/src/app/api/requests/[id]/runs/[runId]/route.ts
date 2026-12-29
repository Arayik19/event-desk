import {callApi} from '@/utils/call-api';

export async function GET(
  _request: Request,
  {params}: RouteContext<'/api/requests/[id]/runs/[runId]'>,
) {
  const {id, runId} = await params;
  const path = `/requests/${encodeURIComponent(id)}/runs/${encodeURIComponent(runId)}`;

  try {
    const response = await callApi(path);

    return Response.json(await response.json(), {status: response.status});
  } catch {
    return Response.json({message: 'The booking desk did not answer.'}, {status: 502});
  }
}

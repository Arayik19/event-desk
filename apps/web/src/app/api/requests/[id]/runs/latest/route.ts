import {callApi} from '@/utils/call-api';

export async function GET(
  _request: Request,
  {params}: RouteContext<'/api/requests/[id]/runs/latest'>,
) {
  const id = encodeURIComponent((await params).id);

  try {
    const response = await callApi(`/requests/${id}/runs/latest`);

    return Response.json(await response.json(), {status: response.status});
  } catch {
    return Response.json({message: 'The booking desk did not answer.'}, {status: 502});
  }
}

import 'server-only';

const TIMEOUT_MS = 15_000;

/** Calls the API from the server. `path` starts with a slash. */
export async function callApi(path: string, init?: RequestInit): Promise<Response> {
  const base = process.env.API_URL ?? 'http://localhost:4000';

  return fetch(`${base}${path}`, {
    ...init,
    cache: 'no-store',
    signal: init?.signal ?? AbortSignal.timeout(TIMEOUT_MS),
  });
}

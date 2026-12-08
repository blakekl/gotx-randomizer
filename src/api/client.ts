export type ApiErrorKind =
  | 'configuration' | 'network' | 'http' | 'json' | 'graphql'
  | 'payload' | 'pagination' | 'input';

export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function configuredEndpoint(): string {
  const configured = import.meta.env.VITE_GRAPHQL_ENDPOINT;
  try {
    if (!configured?.trim()) throw new Error('missing');
    const url = new URL(configured);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.hash) {
      throw new Error('invalid');
    }
    return url.href;
  } catch {
    throw new ApiError('configuration', 'Set VITE_GRAPHQL_ENDPOINT to an absolute HTTP(S) URL without credentials or a fragment.');
  }
}

// Deliberately returns unknown: only the operation adapter can establish a data type.
export async function requestGraphql(
  query: string,
  variables: Record<string, number>,
  signal: AbortSignal,
): Promise<Record<string, unknown>> {
  const endpoint = configuredEndpoint();
  signal.throwIfAborted();
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }), signal,
    });
  } catch {
    signal.throwIfAborted();
    throw new ApiError('network', 'Unable to reach the API.');
  }
  signal.throwIfAborted();
  if (!response.ok) throw new ApiError('http', `API HTTP error (${response.status}).`);
  let envelope: unknown;
  try {
    envelope = await response.json();
  } catch {
    signal.throwIfAborted();
    throw new ApiError('json', 'API returned invalid JSON.');
  }
  signal.throwIfAborted();
  if (!isRecord(envelope)) throw new ApiError('payload', 'Invalid GraphQL response.');
  if ('errors' in envelope) {
    if (!Array.isArray(envelope.errors) || !envelope.errors.every(
      (error: unknown) => isRecord(error) && typeof error.message === 'string',
    )) throw new ApiError('payload', 'Invalid GraphQL errors.');
    // Never present partial data as complete, and do not expose arbitrary server messages.
    if (envelope.errors.length) throw new ApiError('graphql', 'API could not complete the operation.');
  }
  if (!isRecord(envelope.data)) throw new ApiError('payload', 'Missing GraphQL data.');
  return envelope.data;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload.error || `Request failed (${response.status})`, response.status);
  }
  return payload;
}

export function fetchCatalog(signal) {
  return requestJson('/api/components', { signal });
}

export function fetchComponentOptions({ category, ids, query, signal }) {
  const params = new URLSearchParams({
    category,
    ids: ids.join(','),
    q: query,
  });
  const timeoutSignal = AbortSignal.timeout(5000);
  const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
  return requestJson(`/api/components?${params}`, { signal: requestSignal }).catch((error) => {
    if (signal?.aborted) throw error;
    if (timeoutSignal.aborted) {
      throw new ApiError('Could not load component options.', 408);
    }
    throw error;
  });
}

export function requestBuildCheck(productIds, signal) {
  return requestJson('/api/builds/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productIds }),
    signal,
  });
}

export function saveBuild(componentIds, signal) {
  return requestJson('/api/builds', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ components: componentIds }),
    signal,
  });
}

export function fetchBuild(buildId, signal) {
  return requestJson(`/api/builds/${encodeURIComponent(buildId)}`, { signal });
}

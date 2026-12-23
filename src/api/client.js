const OPTIONS_TIMEOUT_MS = 5000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * What a visitor may read about an error. Only messages of our own API are meant for them, not the
 * browser's "Failed to fetch".
 */
export function errorText(error, fallback) {
  return (error?.name === 'ApiError' && error.message) || fallback;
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

// By hand, because AbortSignal.any() is missing in Safari before 17.4, so on every iPhone X.
export async function fetchComponentOptions({ category, ids, signal }) {
  const params = new URLSearchParams({
    category,
    ids: ids.join(','),
  });
  const controller = new AbortController();
  const cancel = () => controller.abort();
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    cancel();
  }, OPTIONS_TIMEOUT_MS);
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  try {
    return await requestJson(`/api/components?${params}`, { signal: controller.signal });
  } catch (error) {
    if (late && !signal?.aborted) throw new ApiError('Could not load component options.', 408);
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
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

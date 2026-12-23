import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, errorText, fetchComponentOptions } from '../src/api/client.js';

// Answers after `delay` ms and can be cancelled, like the real fetch.
const fakeFetch =
  (delay) =>
  (url, { signal }) =>
    new Promise((resolve, reject) => {
      const stop = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
      if (signal.aborted) return stop();
      signal.addEventListener('abort', stop);
      return setTimeout(() => resolve({ ok: true, json: async () => ({ items: [url] }) }), delay);
    });

test('loads options in a browser without AbortSignal.any', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch(0));
  const { any, timeout } = AbortSignal;
  Object.assign(AbortSignal, { any: undefined, timeout: undefined });
  t.after(() => Object.assign(AbortSignal, { any, timeout }));

  const { signal } = new AbortController();
  const { items } = await fetchComponentOptions({ category: 'cpu', ids: ['a', 'b'], signal });
  assert.deepEqual(items, ['/api/components?category=cpu&ids=a%2Cb']);
});

test('cancels the options when another category is opened', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch(1000));
  const controller = new AbortController();
  const request = fetchComponentOptions({ category: 'cpu', ids: [], signal: controller.signal });
  controller.abort();
  await assert.rejects(request, { name: 'AbortError' });
});

test('gives up on options that take too long', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch(60_000));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const request = fetchComponentOptions({ category: 'cpu', ids: [] });
  t.mock.timers.tick(5000);
  await assert.rejects(request, { name: 'ApiError', status: 408 });
});

test('shows only messages of the API to visitors', () => {
  const fallback = 'Could not load component options.';
  assert.equal(errorText(new ApiError('Build not found.', 404), fallback), 'Build not found.');
  assert.equal(errorText(new TypeError('AbortSignal.any is not a function'), fallback), fallback);
  assert.equal(errorText(undefined, fallback), fallback);
});

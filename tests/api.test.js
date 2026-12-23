import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import checkBuild from '../api/builds/check.js';
import createBuild from '../api/builds/index.js';
import { catalog } from '../lib/catalog.js';

/** Calls an API handler the way server.mjs does: with a raw request stream. */
async function post(handler, body) {
  const request = Object.assign(Readable.from([Buffer.from(body)]), {
    method: 'POST',
    headers: {},
  });
  const result = { status: 200 };
  const response = {
    setHeader() {},
    status(code) {
      result.status = code;
      return this;
    },
    json(payload) {
      result.payload = payload;
      return this;
    },
  };
  await handler(request, response);
  return result;
}

for (const [name, handler] of [
  ['POST /api/builds', createBuild],
  ['POST /api/builds/check', checkBuild],
]) {
  test(`${name} answers 400 to a body that is not a JSON object`, async () => {
    for (const body of ['null', '[]', '"text"', '1']) {
      const { status, payload } = await post(handler, body);
      assert.equal(status, 400, body);
      assert.equal(payload.error, 'Request body must be a JSON object.');
    }
  });
}

test('the catalog carries no invented ratings or sales numbers', () => {
  for (const product of catalog.items) {
    assert.equal(product.rating, undefined);
    assert.equal(product.buildCount, undefined);
  }
});

import { catalog, listProductOptions, listProducts } from '../lib/catalog.js';
import { methodNotAllowed, sendApiError, sendJson } from '../lib/api-response.js';

export default function handler(request, response) {
  if (request.method !== 'GET') return methodNotAllowed(response, ['GET']);

  try {
    const category =
      typeof request.query.category === 'string' ? request.query.category : undefined;
    const query = typeof request.query.q === 'string' ? request.query.q : '';
    const sort = typeof request.query.sort === 'string' ? request.query.sort : undefined;
    const rawIds = request.query.ids;
    const selectedIds =
      rawIds === undefined
        ? null
        : (Array.isArray(rawIds) ? rawIds : [rawIds]).flatMap((value) =>
            typeof value === 'string' ? value.split(',').filter(Boolean) : [],
          );
    const listOptions = selectedIds === null ? listProducts : listProductOptions;
    const items = listOptions({
      category,
      query,
      sort,
      selectedIds: selectedIds ?? undefined,
    });

    sendJson(response, 200, {
      items,
      total: items.length,
      currency: catalog.currency,
      updatedAt: catalog.updatedAt,
      source: catalog.source,
      warnings: catalog.warnings,
    });
  } catch (error) {
    sendApiError(response, error);
  }
}

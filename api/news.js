import { methodNotAllowed, sendApiError, sendJson } from '../lib/api-response.js';
import { getNews } from '../lib/news.js';

export default async function handler(request, response) {
  if (request.method !== 'GET') return methodNotAllowed(response, ['GET']);
  try {
    const items = await getNews();
    if (!items.length) return sendJson(response, 502, { error: 'The news feeds are unavailable.' });
    // Vercel's edge keeps the answer, so visitors rarely wait for the feeds.
    response.setHeader(
      'Cache-Control',
      'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
    );
    response.status(200);
    return response.json({ items });
  } catch (error) {
    return sendApiError(response, error);
  }
}

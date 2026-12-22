import { createReadStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import health from './api/health.js';
import categories from './api/categories.js';
import components from './api/components.js';
import saveBuild from './api/builds/index.js';
import checkBuild from './api/builds/check.js';
import getBuild from './api/builds/[id].js';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const distributionDirectory = resolve(projectRoot, 'dist');
const caseModelsDirectory = resolve(projectRoot, 'models/cases');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
};
function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  response.end(JSON.stringify(payload));
}

async function serveCaseModel(request, response, pathname) {
  try {
    const filename = decodeURIComponent(pathname.slice('/models/cases/'.length));
    if (!filename || filename.includes('/') || filename.includes('\\')) {
      return sendJson(response, 400, { error: 'Invalid model path.' });
    }
    const target = resolve(caseModelsDirectory, filename);
    const allowedExtensions = ['.glb', '.gltf', '.bin', '.png', '.jpg', '.jpeg', '.webp'];
    if (
      !target.startsWith(caseModelsDirectory + sep) ||
      !allowedExtensions.includes(extname(target).toLowerCase())
    ) {
      return sendJson(response, 403, { error: 'Forbidden.' });
    }
    const fileInfo = await stat(target);
    if (!fileInfo.isFile()) return sendJson(response, 404, { error: 'Model not found.' });

    const isBinaryGltf = extname(target).toLowerCase() === '.glb';
    const acceptsGzip = (request.headers['accept-encoding'] || '').includes('gzip');
    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(target).toLowerCase()] || 'application/octet-stream',
      ...(isBinaryGltf && acceptsGzip
        ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' }
        : { 'Content-Length': fileInfo.size }),
      'Cache-Control': 'public, max-age=86400',
    });
    const fileStream = createReadStream(target);
    return isBinaryGltf && acceptsGzip
      ? fileStream.pipe(createGzip({ level: 6 })).pipe(response)
      : fileStream.pipe(response);
  } catch {
    return sendJson(response, 404, { error: 'Model not found.' });
  }
}

const apiRoutes = {
  '/api/health': health,
  '/api/categories': categories,
  '/api/components': components,
  '/api/builds': saveBuild,
  '/api/builds/check': checkBuild,
};

// Run the same handlers Vercel runs, with the two response helpers they expect.
function handleApi(request, response, url) {
  let handler = Object.hasOwn(apiRoutes, url.pathname) ? apiRoutes[url.pathname] : null;
  request.query = Object.fromEntries(url.searchParams);
  if (!handler && url.pathname.startsWith('/api/builds/')) {
    handler = getBuild;
    request.query.id = url.pathname.slice('/api/builds/'.length);
  }
  if (!handler) return sendJson(response, 404, { error: 'API route not found.' });

  response.status = (code) => Object.assign(response, { statusCode: code });
  response.json = (payload) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(payload));
  };
  return handler(request, response);
}

async function handleRequest(request, response) {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname.startsWith('/models/cases/')) {
    return serveCaseModel(request, response, url.pathname);
  }
  if (url.pathname.startsWith('/api/')) return handleApi(request, response, url);
  return serveStaticFile(request, response, url.pathname);
}

async function serveStaticFile(request, response, pathname) {
  try {
    const target =
      pathname === '/'
        ? join(distributionDirectory, 'index.html')
        : resolve(distributionDirectory, `.${decodeURIComponent(pathname)}`);
    if (target !== distributionDirectory && !target.startsWith(distributionDirectory + sep)) {
      return sendJson(response, 403, { error: 'Forbidden.' });
    }

    try {
      const content = await readFile(target);
      const headers = {
        'Content-Type': mimeTypes[extname(target).toLowerCase()] || 'application/octet-stream',
        'Cache-Control':
          extname(target) === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
        'Accept-Ranges': 'bytes',
      };
      // Safari only plays video from a server that answers byte-range requests.
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
      if (range) {
        const start = Number(range[1]);
        const end = Math.min(range[2] ? Number(range[2]) : content.length - 1, content.length - 1);
        if (start > end) {
          response.writeHead(416, { 'Content-Range': `bytes */${content.length}` });
          return response.end();
        }
        headers['Content-Range'] = `bytes ${start}-${end}/${content.length}`;
        response.writeHead(206, headers);
        return response.end(content.subarray(start, end + 1));
      }
      response.writeHead(200, headers);
      return response.end(content);
    } catch {
      if (extname(pathname)) return sendJson(response, 404, { error: 'File not found.' });
      const appShell = await readFile(join(distributionDirectory, 'index.html'));
      response.writeHead(200, { 'Content-Type': mimeTypes['.html'], 'Cache-Control': 'no-cache' });
      return response.end(appShell);
    }
  } catch {
    response.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Build not found. Run: pnpm build');
  }
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error('Request handler failed:', error);
    if (!response.headersSent) sendJson(response, 500, { error: 'Unexpected server error.' });
    else response.destroy(error);
  });
});

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '0.0.0.0';
server.listen(port, host, () => {
  console.log(`BuildLab API listening at http://${host}:${port}`);
});

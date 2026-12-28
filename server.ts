import { readdir, readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import { extname, join } from 'node:path';

const publicFolder = join(import.meta.dirname, 'public');

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ts': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const securityHeaders = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' https://www.youtube.com https://accounts.google.com/gsi/client",
    'frame-src https://www.youtube.com https://accounts.google.com/gsi/',
    "connect-src 'self' https://accounts.google.com/gsi/ https://youtube.googleapis.com/youtube/v3/",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-cache',
};

function getFileName(url: string) {
  try {
    return decodeURIComponent(url.split('?')[0]).slice(1) || 'index.html';
  } catch {
    return null;
  }
}

async function readPublicFile(fileName: string) {
  const content = await readFile(join(publicFolder, fileName));
  return extname(fileName) === '.ts' ? stripTypeScriptTypes(content.toString()) : content;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { ...securityHeaders, Allow: 'GET, HEAD' }).end();
    return;
  }

  const fileName = getFileName(request.url ?? '/');
  const publicFiles = await readdir(publicFolder);
  if (!fileName || !publicFiles.includes(fileName)) {
    response.writeHead(404, { ...securityHeaders, 'Content-Type': 'text/plain' }).end('Not found');
    return;
  }

  const content = await readPublicFile(fileName);
  response.writeHead(200, {
    ...securityHeaders,
    'Content-Type': contentTypes[extname(fileName)] ?? 'application/octet-stream',
  });
  response.end(request.method === 'HEAD' ? undefined : content);
}

export function createRadioServer() {
  return createServer((request, response) => {
    handleRequest(request, response).catch((error) => {
      console.error(error);
      if (!response.headersSent) response.writeHead(500, securityHeaders);
      response.end();
    });
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 2026);
  const server = createRadioServer();
  server.on('error', (error: NodeJS.ErrnoException) => {
    console.error(
      error.code === 'EADDRINUSE'
        ? `Port ${port} is already in use. Close the other program or set another PORT.`
        : error,
    );
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`GTA 6 radio is on at http://localhost:${port} (Ctrl+C to stop)`);
  });
}

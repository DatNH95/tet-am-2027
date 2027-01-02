import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const mime = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
};
const port = Number(process.env.PORT ?? 4327);

createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = pathname === '/' ? '/index.html' : /^\/quy-hoach-quang-cao\/?$/.test(pathname) ? '/quy-hoach-quang-cao/index.html' : pathname;
  const isPublic = /^\/(?:index\.html|design-system\.html|news\.html|wishes\.html|quy-hoach-quang-cao\/index\.html|css\/[\w-]+\.css|js\/[\w-]+\.js|assets\/[\w-]+\.(?:svg|png|webp|woff2)|assets\/vds-0\.5\.0\/fonts\/[\w-]+\.woff2)$/.test(file);
  if (!isPublic) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const content = await readFile(new URL(`.${file}`, import.meta.url));
    response.writeHead(200, {
      'Content-Type': mime[file.split('.').at(-1)],
      'Content-Length': content.length,
      'Cache-Control': file.startsWith('/assets/vds-0.5.0/fonts/') ? 'public, max-age=86400' : 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Preview file unavailable');
  }
}).listen(port, '127.0.0.1', () => console.log(`Tết Đinh Mùi 2027 · http://127.0.0.1:${port}/`));

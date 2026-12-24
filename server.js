const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT || 3000);
const root = __dirname;
const routes = {
  'POST /api/registrations': require('./api/registrations'),
  'GET /api/registration-summary': require('./api/registration-summary'),
  'POST /api/admin/login': require('./api/admin/login'),
  'POST /api/admin/logout': require('./api/admin/logout'),
  'GET /api/admin/registrations': require('./api/admin/registrations'),
  'POST /api/admin/registrations': require('./api/admin/registrations'),
  'DELETE /api/admin/registrations': require('./api/admin/registrations'),
  'PATCH /api/admin/registrations': require('./api/admin/registrations'),
  'GET /api/admin/draw': require('./api/admin/draw'),
  'POST /api/admin/draw': require('./api/admin/draw'),
  'PATCH /api/admin/draw': require('./api/admin/draw'),
  'DELETE /api/admin/draw': require('./api/admin/draw'),
  'GET /api/draw': require('./api/draw')
};
const publicFiles = new Set(['index.html', 'admin.html', 'santa.html', 'styles.css', 'admin.css', 'santa.css', 'santa-animations.css', 'script.js', 'admin.js', 'santa.js', 'christmas-santa.png', 'christmas-3d-cast.png', 'christmas-3d-sweets.png', 'christmas-3d-reindeer.svg', 'christmas-3d-gift.svg', 'christmas-3d-treasure.svg', 'secret-santa-jingle-bells.mp3']);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 10000) reject(new Error('Request too large'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const handler = routes[`${req.method} ${url.pathname}`];
  if (handler) {
    try {
      req.query = Object.fromEntries(url.searchParams);
      req.body = ['POST', 'PATCH'].includes(req.method) ? await readJson(req) : undefined;
      res.status = status => { res.statusCode = status; return res; };
      res.json = data => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.end(JSON.stringify(data));
        return res;
      };
      await handler(req, res);
    } catch (error) {
      console.error(error.message);
      if (!res.writableEnded) res.status(400).json({ error: 'The request could not be processed.' });
    }
    return;
  }
  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  if (!publicFiles.has(requested)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
    return res.end('Not found');
  }
  const file = path.join(root, requested);
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(file).pipe(res);
});

server.listen(port, () => console.log(`Godrej Nest registration site: http://localhost:${port}`));

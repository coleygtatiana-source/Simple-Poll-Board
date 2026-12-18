// Poll Board - starter server (Node.js built-in modules only: no Express, no npm packages)
// Run with:  node server.js   then open http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jsx': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

// ---- In-memory "database" (resets when the server restarts) ----
const polls = [];
let nextPollId = 1;

// ---- Provided helpers (you may use them as they are) ----

// Sends `data` as JSON with the given HTTP status code.
function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// Reads the request body and parses it as JSON.
// Returns a Promise that rejects if the body is not valid JSON.
// Usage:  const body = await readJsonBody(req);
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      raw += chunk;
      if (raw.length > 100000) tooLarge = true;
    });
    req.on('end', () => {
      if (tooLarge) return reject(new Error('Body too large'));
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

// Serves files from the public/ folder.
function serveStatic(res, pathname) {
  let relative;
  try {
    relative = decodeURIComponent(pathname);
  } catch (err) {
    return sendJson(res, 400, { error: 'Bad request' });
  }
  if (relative === '/') relative = '/index.html';

  const filePath = path.join(PUBLIC_DIR, relative);
  // Never serve anything outside the public folder (blocks ../ tricks)
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return sendJson(res, 404, { error: 'Not found' });
  }
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'Not found' });
    const type = MIME_TYPES[path.extname(filePath)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  });
}

// ---- TODO: your code ----
// Implement the API described in the assignment. Add helper functions as you see fit
// (for example: validate the input of POST /api/polls, find a poll by id, ...).

// Called for every request whose path starts with /api.
// `pathname` is the URL path without the query string, e.g. "/api/polls/3/vote".
async function handleApi(req, res, pathname) {
  // TODO: GET  /api/polls
  // TODO: POST /api/polls
  // TODO: GET  /api/polls/:id
  // TODO: POST /api/polls/:id/vote

  sendJson(res, 404, { error: 'Not found' });
}

// ---- Server (provided) ----
const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
    } else if (req.method === 'GET') {
      serveStatic(res, pathname);
    } else {
      sendJson(res, 404, { error: 'Not found' });
    }
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Poll Board running at http://localhost:${PORT}`);
});

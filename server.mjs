import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3002);
const host = process.env.HOST || '0.0.0.0';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon'
};

// ---------- local Arena test server (mock Firestore REST) ----------
// Only used by `npm run dev` when the page is opened with ?arenaLocal=1.
// It answers the same REST calls as Firestore from memory, so two local browser contexts
// can test the full Arena flow without touching the real glimmerfall-shared project.
const mockDocs = new Map(); // key: "<collection>/<docId>" -> { name, fields, createTime, updateTime }
const MOCK_PREFIX = '/mock-firestore/v1/projects/';
const MOCK_MARKER = '/databases/(default)/documents';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1000000) req.destroy();
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function mockError(res, status, message, reason) {
  sendJson(res, status, { error: { code: status, message, status: reason } });
}

function decodeScalar(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return !!v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('nullValue' in v) return null;
  return undefined;
}

async function handleMockFirestore(req, res, url) {
  const pathname = url.pathname;
  const markerIdx = pathname.indexOf(MOCK_MARKER);
  if (markerIdx < 0) return false;
  const projectId = pathname.slice(MOCK_PREFIX.length, markerIdx);
  const tail = pathname.slice(markerIdx + MOCK_MARKER.length);
  const baseName = `projects/${projectId}/databases/(default)/documents`;

  try {
    if (tail === ':runQuery') {
      if (req.method !== 'POST') { mockError(res, 405, 'Method not allowed', 'INVALID_ARGUMENT'); return true; }
      const body = await readJsonBody(req);
      const q = (body && body.structuredQuery) || {};
      const collection = q.from && q.from[0] && q.from[0].collectionId;
      let items = [];
      if (collection) {
        const prefix = `${collection}/`;
        for (const [key, doc] of mockDocs) {
          if (!key.startsWith(prefix)) continue;
          let ok = true;
          const ff = q.where && q.where.fieldFilter;
          if (ff && ff.field && ff.field.fieldPath) {
            const want = decodeScalar(ff.value);
            const got = decodeScalar(doc.fields[ff.field.fieldPath]);
            if (ff.op === 'EQUAL') ok = got === want;
            else if (ff.op !== 'EQUAL') ok = false;
          }
          if (ok) items.push({ document: JSON.parse(JSON.stringify(doc)) });
        }
      }
      const limit = Number(q.limit);
      if (Number.isFinite(limit) && limit > 0) items = items.slice(0, limit);
      if (!items.length) items = [{ readTime: new Date().toISOString() }];
      sendJson(res, 200, items);
      return true;
    }

    const parts = tail.split('/').filter(Boolean).map((p) => decodeURIComponent(p));
    if (parts.length === 1 && req.method === 'POST') {
      const collection = parts[0];
      const docId = url.searchParams.get('documentId');
      if (!docId) { mockError(res, 400, 'Missing documentId', 'INVALID_ARGUMENT'); return true; }
      const key = `${collection}/${docId}`;
      if (mockDocs.has(key)) { mockError(res, 409, 'Document already exists', 'ALREADY_EXISTS'); return true; }
      const body = await readJsonBody(req);
      const now = new Date().toISOString();
      const doc = { name: `${baseName}/${collection}/${docId}`, fields: body.fields || {}, createTime: now, updateTime: now };
      mockDocs.set(key, doc);
      sendJson(res, 200, doc);
      return true;
    }

    if (parts.length === 2) {
      const [collection, docId] = parts;
      const key = `${collection}/${docId}`;
      if (req.method === 'GET') {
        const doc = mockDocs.get(key);
        if (!doc) { mockError(res, 404, 'Document not found', 'NOT_FOUND'); return true; }
        sendJson(res, 200, doc);
        return true;
      }
      if (req.method === 'PATCH') {
        const doc = mockDocs.get(key);
        if (!doc) { mockError(res, 404, 'Document not found', 'NOT_FOUND'); return true; }
        const body = await readJsonBody(req);
        const incoming = body.fields || {};
        const mask = url.searchParams.getAll('updateMask.fieldPaths');
        let fields;
        if (mask.length) {
          fields = { ...doc.fields };
          for (const rawPath of mask) {
            const field = rawPath.includes('.') ? rawPath.split('.').pop() : rawPath;
            if (field in incoming) fields[field] = incoming[field];
            else delete fields[field];
          }
        } else {
          fields = { ...incoming };
        }
        doc.fields = fields;
        doc.updateTime = new Date().toISOString();
        sendJson(res, 200, doc);
        return true;
      }
      if (req.method === 'DELETE') {
        mockDocs.delete(key);
        sendJson(res, 200, {});
        return true;
      }
    }

    mockError(res, 404, 'Not found', 'NOT_FOUND');
    return true;
  } catch (err) {
    mockError(res, 400, 'Bad request', 'INVALID_ARGUMENT');
    return true;
  }
}

// ---------- static file server ----------

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith(MOCK_PREFIX)) {
      const handled = await handleMockFirestore(req, res, url);
      if (handled) return;
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.listen(port, host, () => {
  console.log(`GlimmerFall Rumble is running at http://localhost:${port}`);
});

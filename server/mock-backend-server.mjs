// mock-backend-server.mjs
// A fake backend for testing. Answers POST /ask with a fixed reply.
import http from 'node:http';
import { REQUIRED_REQUEST_KEYS } from '../src/assistant/backend-contract.js';

const PORT = 8001;

// CORS headers. They tell the browser that a page on another address may call us.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  // Some Chrome versions ask for this when a public page calls localhost.
  'Access-Control-Allow-Private-Network': 'true',
};

const server = http.createServer((req, res) => {
  // The browser first sends OPTIONS (a preflight) to ask if POST is allowed.
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/ask') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        res.writeHead(400, CORS);
        res.end('bad json');
        return;
      }
      // A missing field is a 422, so we find the mistake here.
      const missing = REQUIRED_REQUEST_KEYS.filter((key) => !(key in payload));
      if (missing.length > 0) {
        console.log('422, missing fields:', missing.join(', '));
        res.writeHead(422, { ...CORS, 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: `missing fields: ${missing.join(', ')}` }));
        return;
      }
      console.log('got question:', payload.question);
      // Same reply shape as John's backend: answer, retrieval_ms, llm_ms.
      res.writeHead(200, { ...CORS, 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          answer: `Mock answer to: ${payload.question}`,
          retrieval_ms: 1,
          llm_ms: 1,
        }),
      );
    });
    return;
  }

  res.writeHead(404, CORS);
  res.end('not found');
});

server.listen(PORT, () => {
  console.log(`Mock backend on http://localhost:${PORT}/ask`);
});
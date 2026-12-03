#!/usr/bin/env node
// ============================================================================
// scripts/read-surface.mjs — one ORIGIN serving the read-only page and the
// gateway behind it.
//
// WHY AN ORIGIN SERVER AND NOT JUST A STATIC FILE. `hc-http-gw` sends NO CORS
// headers — measured, and there is no CORS handling anywhere in its source. So
// a page served from any other origin cannot fetch it: the browser blocks the
// response before the page sees it. Serving the page and PROXYING the gateway
// under one host removes the problem rather than working around it, and it is
// the same shape a TLS proxy would take in front of both later. No CORS header
// is added anywhere, because none is needed when there is one origin.
//
// IT PROXIES READS ONLY, AND REFUSES EVERYTHING ELSE. GET only; the path must
// start with /api/; and the zome function named in the path must appear in
// dna/gateway-read-allowlist.json, which is re-read from disk on every request
// so it cannot drift from what check-gateway-allowlist.mjs verifies. That is a
// FOURTH refusal layer on top of the gateway's own three -- redundant on
// purpose, because this is the process that would face the public.
//
// IT LOGS NOTHING ABOUT A READ. No request line, no path, no payload, no
// address. The only output is startup and hard errors. `RUST_LOG=off` does the
// same for the gateway -- verified: twelve claims served, zero log lines. That
// is a PROPERTY OF THIS CONFIGURATION, not of the protocol, and a reader
// cannot check it from outside, which is why it is disclosed rather than
// claimed.
//
// NAMING THE TUNNEL OPERATOR IS THE SERVER'S JOB, NOT A HAND-EDIT. The page's
// disclosure says whoever terminates TLS "should be named here when one is in
// use". Writing that name into the HTML would make the page lie whenever it is
// served on localhost, and leaving it out makes it lie whenever a tunnel is
// up. So the server states it: `--tunnel <operator>` is what starts a public
// run, and `GET /disclosure.json` reports it. The page renders whichever
// sentence is true, and the two cannot drift apart because only one of them
// is ever a fact about the running process.
//
//   node scripts/read-surface.mjs                 # 127.0.0.1:8080, no tunnel
//   node scripts/read-surface.mjs --port 8080 --gateway 8788
//   node scripts/read-surface.mjs --tunnel Cloudflare
// ============================================================================
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const argv = process.argv.slice(2);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };

const PORT = Number(val('--port', 8080));
const GATEWAY = Number(val('--gateway', 8788));
const HOST = val('--host', '127.0.0.1');
// Who terminates TLS in front of this process, when anybody does. Named on the
// page verbatim, so it is a name a reader can go and look up -- not "a tunnel".
const TUNNEL = val('--tunnel', null);
const ROOT = new URL('../site/read/', import.meta.url).pathname;
const ALLOWLIST = new URL('../dna/gateway-read-allowlist.json', import.meta.url).pathname;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** Re-read every request, so the served surface cannot drift from the gate. */
function allowedFns() {
  try {
    return new Set(JSON.parse(readFileSync(ALLOWLIST, 'utf8')).allowed);
  } catch {
    return new Set();
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);

  if (req.method !== 'GET') {
    res.writeHead(405, { allow: 'GET' }).end('GET only');
    return;
  }

  // ---- what the page needs to tell the truth about its own exposure --------
  if (url.pathname === '/disclosure.json') {
    res.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    }).end(JSON.stringify({ tunnel: TUNNEL }));
    return;
  }

  // ---- gateway proxy, reads only -------------------------------------------
  if (url.pathname.startsWith('/api/')) {
    const rest = url.pathname.slice('/api/'.length);
    const parts = rest.split('/');
    // {dna}/{app}/{zome}/{fn}
    if (parts.length !== 4) {
      res.writeHead(400, { 'content-type': 'text/plain' }).end('expected /api/{dna}/{app}/{zome}/{fn}');
      return;
    }
    const fn = parts[3];
    if (!allowedFns().has(fn)) {
      res.writeHead(403, { 'content-type': 'text/plain' })
        .end(`${fn} is not in the read allowlist`);
      return;
    }
    const target = `http://127.0.0.1:${GATEWAY}/${rest}${url.search}`;
    try {
      const upstream = await fetch(target);
      const body = await upstream.arrayBuffer();
      res.writeHead(upstream.status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      }).end(Buffer.from(body));
    } catch {
      res.writeHead(502, { 'content-type': 'text/plain' })
        .end('the gateway is not answering on 127.0.0.1:' + GATEWAY);
    }
    return;
  }

  // ---- static page ---------------------------------------------------------
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const safe = normalize(rel).replace(/^(\.\.(\/|$))+/, '');
  try {
    const buf = await readFile(join(ROOT, safe));
    res.writeHead(200, {
      'content-type': TYPES[extname(safe)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
      // No inline script and no external origin is needed, so say so.
      'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:",
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    }).end(buf);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`read surface on http://${HOST}:${PORT}  ->  gateway 127.0.0.1:${GATEWAY}`);
  console.log(`allowlist: ${allowedFns().size} read externs, re-read per request`);
  console.log('no read is logged by this process');
  console.log(TUNNEL
    ? `tunnel operator NAMED ON THE PAGE: ${TUNNEL} — it terminates TLS and can see requests`
    : 'no tunnel declared; the page says so rather than naming one');
});

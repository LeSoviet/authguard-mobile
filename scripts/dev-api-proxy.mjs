/**
 * Dev-only reverse proxy so a phone can reach the local API.
 *
 * Why this exists: the API is started with uvicorn (Python). On a Windows
 * network profile that is marked Public, Python inbound traffic is blocked,
 * while Node (already used by Metro) is allowed. This forwards the phone's
 * requests to the API on loopback, so no firewall rule or admin shell is needed.
 *
 * It forwards bytes only: no buffering, no logging, no header rewriting beyond
 * the Host header. Cookies pass through untouched, which is what identity needs.
 *
 * Usage:
 *   node scripts/dev-api-proxy.mjs [listenPort] [targetPort] [targetHost]
 *   node scripts/dev-api-proxy.mjs 8100 8000 127.0.0.1
 *
 * Point EXPO_PUBLIC_API_URL at http://<LAN-IP>:<listenPort>.
 */

import http from "node:http";

const listenPort = Number(process.argv[2] ?? 8100);
const targetPort = Number(process.argv[3] ?? 8000);
const targetHost = process.argv[4] ?? "127.0.0.1";

const server = http.createServer((request, response) => {
  const upstream = http.request(
    {
      host: targetHost,
      port: targetPort,
      method: request.method,
      path: request.url,
      headers: { ...request.headers, host: `${targetHost}:${targetPort}` },
    },
    (upstreamResponse) => {
      response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
      upstreamResponse.pipe(response);
    },
  );

  upstream.on("error", () => {
    if (!response.headersSent) {
      response.writeHead(502, { "content-type": "application/json" });
    }
    response.end(JSON.stringify({ detail: "api_unreachable" }));
  });

  request.pipe(upstream);
});

server.listen(listenPort, "0.0.0.0", () => {
  process.stdout.write(
    `Dev proxy on http://0.0.0.0:${listenPort} -> http://${targetHost}:${targetPort}\n`,
  );
});

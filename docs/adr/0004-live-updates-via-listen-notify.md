# Live updates through Postgres LISTEN/NOTIFY and a WebSocket

ADR 0003 drops Convex, so we lose its live queries. A grocery List needs them: one person shops while another adds items at home. After each write, the server runs a Postgres NOTIFY on the Household's channel. Each signed-in client holds a WebSocket for its Household, and a notice makes the client refetch the matching queries. The event carries no data, only what changed, so the normal API still enforces access.

The transport is a WebSocket rather than server-sent events because React Native ships `WebSocket` in core and has no `EventSource`. One transport serves the web app and a later Expo app.

Next.js 16 cannot accept a WebSocket upgrade, so the socket lives in a `realtime` process started from the same image as the app, the pattern ADR 0005 already uses for the worker. Docker Compose runs four services: app, worker, realtime and Postgres. A browser cannot set headers on a WebSocket, so a client first asks the API for a short-lived ticket and sends it as the socket's first message. Each realtime process holds one dedicated LISTEN connection and fans notices out to the sockets it owns. NOTIFY reaches every listening connection, so this holds when more than one process runs.

## Considered options

- Server-sent events, the earlier form of this decision: React Native has no `EventSource`, the polyfills ride XHR text streaming and drop when the app backgrounds, and HTTP/1.1 caps connections per origin unless every self-hoster's proxy gets HTTP/2 and response buffering right.
- Refetch on focus only: two people on one List would see stale items.
- A sync engine such as Zero or ElectricSQL: another container for self-hosters to run, and a second data path to secure.
- Self-hosted Convex, which has live queries built in: its backend is licensed FSL-1.1-Apache-2.0, which is not an open-source licence, so a self-hoster would run a backend carrying fewer rights than the app on top of it (ADR 0001).

## Consequences

NOTIFY is fire and forget. A phone that was asleep during a write misses the notice, so on every reconnect the client invalidates its Household's queries before it trusts another notice.

PGlite answers LISTEN through its own `listen()` method, not the `postgres` driver's. `@family/db` owns the listener interface so tests and production run the same fan-out code (ADR 0006).

An outside API client holding a token opens this same socket. We do not build a second one for it.

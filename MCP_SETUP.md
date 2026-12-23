# Remote Claude MCP Setup Guide

WeGoVroom exposes a genuine remote Model Context Protocol (MCP) server built with the official `@modelcontextprotocol/sdk` using Streamable HTTP transport and OAuth 2.1 + PKCE (`S256`).

## Endpoints

| Endpoint | Purpose |
| --- | --- |
| `/api/mcp` | Remote MCP Server (Streamable HTTP, Bearer OAuth token) |
| `/.well-known/oauth-protected-resource` | RFC 9728 Protected Resource Metadata |
| `/.well-known/oauth-authorization-server` | RFC 8414 Authorization Server Metadata |
| `/api/oauth/register` | Dynamic Client Registration (RFC 7591) |
| `/oauth/authorize` | Firebase-backed user consent screen |
| `/api/oauth/token` | PKCE (`S256`) token exchange & refresh |

## Connecting Claude

1. Deploy WeGoVroom to a public HTTPS URL (e.g., Vercel).
2. Set `NEXT_PUBLIC_APP_URL`, `MCP_TOKEN_SECRET`, and `FIREBASE_SERVICE_ACCOUNT_JSON` (server-only) in your deployment environment variables.
3. Open Claude → **Settings → Connectors → Add custom connector**.
4. Enter `https://<your-domain>/api/mcp`.
5. Complete the WeGoVroom OAuth consent screen using your Firebase account.

## Available MCP Tools (12 Total)

1. `get_my_profile` — Retrieve the connected user's profile.
2. `search_locations` — Resolve location names and coordinates.
3. `search_pool_rides` — Search real published shared rides in Firestore.
4. `get_private_ride_quotes` — Deterministic INR fare estimates (Bike → SUV).
5. `compare_ride_options` — Factual shared vs private comparison data.
6. `create_pool_ride_draft` — **Primary assignment tool**: creates a Firestore draft with `source: "CLAUDE_MCP"`.
7. `list_my_drafts` — List unpublished drafts owned by the user.
8. `update_ride_draft` — Edit a draft with optimistic concurrency (`version`).
9. `get_my_bookings` — List bookings and private ride requests.
10. `get_my_hosted_rides` — List hosted rides and live seat counts.
11. `prepare_pool_reservation` — Preview reservation cost without consuming seats.
12. `get_ride_details` — Retrieve live details and availability for a ride.

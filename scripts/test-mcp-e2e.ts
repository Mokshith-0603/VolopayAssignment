/**
 * Live End-to-End Test for WeGoVroom OAuth 2.1 + PKCE + Remote MCP Server
 *
 * Run while `npm run start` is listening on http://localhost:3000:
 *   npx tsx scripts/test-mcp-e2e.ts
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function main() {
  assert.ok(process.env.TEST_FIREBASE_ID_TOKEN, 'Set TEST_FIREBASE_ID_TOKEN to a real signed-in test user token.');
  // 1. Check logo asset is served
  const logoRes = await fetch(`${BASE}/logo.jpeg`);
  assert.equal(logoRes.status, 200, 'Logo asset /logo.jpeg should be served with 200');
  console.log('✓ /logo.jpeg served (200 OK)');

  // 2. Check RFC 9728 Protected Resource Metadata
  const prRes = await fetch(`${BASE}/.well-known/oauth-protected-resource`);
  assert.equal(prRes.status, 200);
  const prJson = await prRes.json();
  assert.ok(prJson.resource.endsWith('/api/mcp'));
  assert.ok(Array.isArray(prJson.scopes_supported));
  console.log('✓ /.well-known/oauth-protected-resource valid');

  // 3. Check RFC 8414 Authorization Server Metadata
  const asRes = await fetch(`${BASE}/.well-known/oauth-authorization-server`);
  assert.equal(asRes.status, 200);
  const asJson = await asRes.json();
  assert.ok(asJson.authorization_endpoint.endsWith('/oauth/authorize'));
  assert.ok(asJson.token_endpoint.endsWith('/api/oauth/token'));
  assert.ok(asJson.registration_endpoint.endsWith('/api/oauth/register'));
  assert.deepEqual(asJson.code_challenge_methods_supported, ['S256']);
  console.log('✓ /.well-known/oauth-authorization-server valid');

  // 4. Check RFC 7591 Dynamic Client Registration
  const regRes = await fetch(`${BASE}/api/oauth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Claude E2E Test',
      redirect_uris: ['https://claude.ai/api/mcp/auth_callback'],
    }),
  });
  assert.equal(regRes.status, 201);
  const regJson = await regRes.json();
  assert.ok(regJson.client_id);
  console.log(`✓ /api/oauth/register returned client_id=${regJson.client_id}`);

  // 5. Check unauthenticated /api/mcp returns 401 + WWW-Authenticate
  const unauthRes = await fetch(`${BASE}/api/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
  assert.equal(unauthRes.status, 401);
  const wwwAuth = unauthRes.headers.get('www-authenticate') || '';
  assert.ok(wwwAuth.includes('oauth-protected-resource'));
  console.log('✓ /api/mcp unauthenticated returns 401 with WWW-Authenticate discovery');

  // 6. Execute full OAuth 2.1 + PKCE S256 handshake
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');

  const approveRes = await fetch(`${BASE}/api/oauth/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idToken: process.env.TEST_FIREBASE_ID_TOKEN,
      email: 'e2e@wegovroom.example',
      name: 'E2E Tester',
      clientId: regJson.client_id,
      redirectUri: 'https://claude.ai/api/mcp/auth_callback',
      codeChallenge: challenge,
    }),
  });
  assert.equal(approveRes.status, 200);
  const { code } = await approveRes.json();
  assert.ok(code);

  const tokenRes = await fetch(`${BASE}/api/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      client_id: regJson.client_id,
      redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
    }),
  });
  assert.equal(tokenRes.status, 200);
  const tokenJson = await tokenRes.json();
  assert.ok(tokenJson.access_token);
  console.log('✓ OAuth 2.1 + PKCE S256 handshake issued real Bearer access_token');

  const mcpHeaders = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: `Bearer ${tokenJson.access_token}`,
  };

  // 7. MCP initialize
  const initRes = await fetch(`${BASE}/api/mcp`, {
    method: 'POST',
    headers: mcpHeaders,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'claude-e2e', version: '1.0.0' },
      },
    }),
  });
  assert.equal(initRes.status, 200);
  const initJson = await initRes.json();
  assert.equal(initJson.result?.serverInfo?.name, 'wegovroom-mcp');
  console.log('✓ MCP initialize succeeded (serverInfo.name=wegovroom-mcp)');

  // 8. MCP tools/list — verify all 12 tools discovered
  const listRes = await fetch(`${BASE}/api/mcp`, {
    method: 'POST',
    headers: mcpHeaders,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
    }),
  });
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  const toolNames: string[] = (listJson.result?.tools || []).map((t: { name: string }) => t.name);
  assert.equal(toolNames.length, 12, `Expected 12 MCP tools, got ${toolNames.length}: ${toolNames.join(', ')}`);
  assert.ok(toolNames.includes('create_pool_ride_draft'));
  console.log(`✓ MCP tools/list discovered all 12 tools: ${toolNames.join(', ')}`);

  // 9. MCP tools/call — search_locations ("Bengaluru")
  const locCallRes = await fetch(`${BASE}/api/mcp`, {
    method: 'POST',
    headers: mcpHeaders,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'search_locations',
        arguments: { query: 'Bengaluru', limit: 5 },
      },
    }),
  });
  assert.equal(locCallRes.status, 200);
  const locCallJson = await locCallRes.json();
  const locPayload = JSON.parse(locCallJson.result.content[0].text);
  assert.ok(locPayload.locations.length >= 3, 'Should return multiple Bengaluru locations');
  console.log(`✓ MCP tools/call search_locations("Bengaluru") returned ${locPayload.locations.length} locations`);

  // 10. MCP tools/call — get_private_ride_quotes (Koramangala -> BLR Airport)
  const quoteRes = await fetch(`${BASE}/api/mcp`, {
    method: 'POST',
    headers: mcpHeaders,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'get_private_ride_quotes',
        arguments: {
          pickup: 'Koramangala, Bengaluru',
          destination: 'Kempegowda International Airport (BLR)',
          passengerCount: 2,
        },
      },
    }),
  });
  assert.equal(quoteRes.status, 200);
  const quoteJson = await quoteRes.json();
  const quotePayload = JSON.parse(quoteJson.result.content[0].text);
  assert.ok(quotePayload.quotes.length >= 3);
  console.log(
    `✓ MCP tools/call get_private_ride_quotes returned ${quotePayload.quotes.length} vehicle quotes (${quotePayload.distanceKm} km, ${quotePayload.distanceSource})`
  );

  const draftRes = await fetch(`${BASE}/api/mcp`, {
    method: 'POST', headers: mcpHeaders,
    body: JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: {
      name: 'create_pool_ride_draft', arguments: {
        pickupLocation: 'Koramangala, Bengaluru', destinationLocation: 'Whitefield, Bengaluru',
        departureDate: '2026-12-25', departureTime: '17:00', availableSeats: 3,
        pricePerSeat: 100, description: 'Submission demo: edit this draft before publishing.',
      },
    } }),
  });
  assert.equal(draftRes.status, 200);
  const draftJson = await draftRes.json();
  assert.ok(!draftJson.result.isError, 'Draft tool must persist successfully');
  const draft = JSON.parse(draftJson.result.content[0].text);
  assert.equal(draft.success, true);
  assert.ok(draft.editUrl.includes('/my-rides/drafts/'));
  console.log('MCP created a real editable Firestore ride draft.');
  console.log('All 11 live OAuth/MCP checks passed.');
}

main().catch((err) => {
  console.error('❌ E2E test failed:', err);
  process.exit(1);
});

/**
 * Core Logic & Security Verification Suite
 * Runs deterministically with zero external API keys.
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {
  calculatePrivateFare,
  calculateSharedBookingTotal,
  calculateSplitExpensePerSeat,
  rupeesToPaise,
} from '../src/lib/pricing';
import {
  haversineDistanceKm,
  matchesLocationQuery,
  resolveLocationCoordinates,
} from '../src/lib/locations';
import {
  signMcpToken,
  verifyMcpToken,
  verifyPkceS256,
} from '../src/lib/mcp/tokens';

// 1. Verify integer paise private fare calculation
const miniFare = calculatePrivateFare('MINI', 30, 45, 'ESTIMATED_ROAD');
assert.equal(miniFare.baseFarePaise, 5000);
assert.equal(miniFare.distanceChargePaise, 39000);
assert.equal(miniFare.timeChargePaise, 6750);
assert.ok(miniFare.totalPaise > miniFare.baseFarePaise + miniFare.distanceChargePaise);
assert.equal(miniFare.isDemoPricing, true);

// 2. Verify shared seat reservation total & ₹5/seat platform fee
const sharedTotals = calculateSharedBookingTotal(rupeesToPaise(150), 2);
assert.equal(sharedTotals.baseAmountPaise, 30000);
assert.equal(sharedTotals.platformFeePaise, 1000); // ₹5 × 2
assert.equal(sharedTotals.totalAmount, 310);

// 3. Verify free ride has ₹0 platform fee
const freeTotals = calculateSharedBookingTotal(0, 1);
assert.equal(freeTotals.totalAmount, 0);

// 4. Verify split expense calculator
assert.equal(calculateSplitExpensePerSeat(600, 3), 150); // 600 / (3 + 1 driver)

// 5. Verify location resolution & 3 km proximity matching (pan-India + Bengaluru)
const kora = resolveLocationCoordinates('Koramangala, Bengaluru');
const silk = resolveLocationCoordinates('Central Silk Board, Bengaluru');
assert.ok(kora && silk);
assert.ok(haversineDistanceKm(kora, silk) < 3.0, 'Silk Board should be within 3 km of Koramangala');
assert.equal(matchesLocationQuery('Central Silk Board, Bengaluru', silk, 'Koramangala, Bengaluru', kora, 3), true);

const blrAirport = resolveLocationCoordinates('Kempegowda International Airport (BLR)');
assert.ok(blrAirport);
assert.equal(matchesLocationQuery('Kempegowda International Airport (BLR)', blrAirport, 'Koramangala, Bengaluru', kora, 3), false);

const mumBkc = resolveLocationCoordinates('Bandra Kurla Complex (BKC), Mumbai');
assert.ok(mumBkc, 'Mumbai BKC should resolve pan-India');

// 6. Verify OAuth 2.1 HMAC token signing + verification + tamper resistance
process.env.MCP_TOKEN_SECRET = crypto.randomBytes(32).toString('hex');
const token = signMcpToken({
  typ: 'access_token',
  sub: 'user_abc',
  email: 'test@example.com',
  name: 'Test User',
  cid: 'mcp_123',
  clientId: 'claude',
  scopes: ['drafts:write'],
  exp: Math.floor(Date.now() / 1000) + 60,
});
const verified = verifyMcpToken(token, 'access_token');
assert.ok(verified);
assert.equal(verified.sub, 'user_abc');
assert.equal(verifyMcpToken(token, 'auth_code'), null, 'Wrong token type must fail');
assert.equal(verifyMcpToken(token + 'x', 'access_token'), null, 'Tampered token must fail');

// 7. Verify PKCE S256 check
const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const challenge = crypto
  .createHash('sha256')
  .update(verifier)
  .digest('base64')
  .replace(/=/g, '')
  .replace(/\+/g, '-')
  .replace(/\//g, '_');
assert.equal(verifyPkceS256(verifier, challenge), true);
assert.equal(verifyPkceS256('wrong-verifier', challenge), false);

// 8. Verify zero embedded AI SDKs in package.json
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
const forbidden = ['openai', '@anthropic-ai/sdk', '@google/generative-ai', 'langchain', 'ai'];
for (const bad of forbidden) {
  assert.equal(bad in allDeps, false, `Forbidden AI package detected: ${bad}`);
}

console.log('All 8 core verification suites passed (pricing, fees, proximity, OAuth/PKCE, zero-AI audit).');

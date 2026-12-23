import crypto from 'crypto';

export interface McpTokenPayload {
  typ: 'auth_code' | 'access_token' | 'refresh_token';
  sub: string; // Firebase user UID
  email: string;
  name: string;
  cid: string; // connectionId
  clientId: string;
  scopes: string[];
  codeChallenge?: string;
  redirectUri?: string;
  iat: number;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.MCP_TOKEN_SECRET;
  if (!secret || secret.length < 32 || secret.startsWith('replace_with_')) {
    throw new Error('Configure a private MCP_TOKEN_SECRET of at least 32 characters.');
  }
  return secret;
}

function b64urlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function b64urlDecode(input: string): string {
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

export function signMcpToken(payload: Omit<McpTokenPayload, 'iat'>): string {
  const full: McpTokenPayload = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
  };
  const body = b64urlEncode(JSON.stringify(full));
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(body)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${body}.${sig}`;
}

export function verifyMcpToken(
  token: string,
  expectedType?: McpTokenPayload['typ']
): McpTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSecret())
      .update(body)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const payload = JSON.parse(b64urlDecode(body)) as McpTokenPayload;
    if (expectedType && payload.typ !== expectedType) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifyPkceS256(verifier: string, challenge: string): boolean {
  const computed = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const a = Buffer.from(computed);
  const b = Buffer.from(challenge);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const SUPPORTED_SCOPES = [
  'profile:read',
  'rides:read',
  'drafts:read',
  'drafts:write',
  'bookings:read',
];

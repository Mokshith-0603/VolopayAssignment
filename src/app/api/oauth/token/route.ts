import { NextRequest, NextResponse } from 'next/server';
import { signMcpToken, verifyMcpToken, verifyPkceS256 } from '@/lib/mcp/tokens';
import { getAdminDb } from '@/lib/firebase/admin';

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function POST(req: NextRequest) {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
    Pragma: 'no-cache',
  };
  const contentType = req.headers.get('content-type') || '';
  let params: Record<string, string> = {};

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const form = await req.formData();
    form.forEach((v, k) => {
      params[k] = String(v);
    });
  } else {
    params = await req.json().catch(() => ({}));
  }

  const grantType = params.grant_type;

  if (grantType === 'authorization_code') {
    const code = params.code;
    const codeVerifier = params.code_verifier;
    if (!code) {
      return NextResponse.json({ error: 'invalid_request', error_description: 'Missing code' }, { status: 400, headers: cors });
    }
    const payload = verifyMcpToken(code, 'auth_code');
    if (!payload) {
      return NextResponse.json({ error: 'invalid_grant', error_description: 'Invalid or expired authorization code' }, { status: 400, headers: cors });
    }
    if (params.client_id !== payload.clientId || params.redirect_uri !== payload.redirectUri || !payload.codeChallenge) {
      return NextResponse.json({ error: 'invalid_grant' }, { status: 400, headers: cors });
    }
    if (payload.codeChallenge) {
      if (!codeVerifier || !verifyPkceS256(codeVerifier, payload.codeChallenge)) {
        return NextResponse.json({ error: 'invalid_grant', error_description: 'PKCE verification failed' }, { status: 400, headers: cors });
      }
    }

    const db = getAdminDb();
    if (!db) return NextResponse.json({ error: 'temporarily_unavailable' }, { status: 503, headers: cors });
    const consumed = await db.runTransaction(async (tx) => {
      const ref = db.collection('mcpConnections').doc(payload.cid);
      const snap = await tx.get(ref);
      if (!snap.exists || snap.data()?.userId !== payload.sub || snap.data()?.revokedAt || snap.data()?.codeUsedAt) return false;
      tx.update(ref, { codeUsedAt: new Date().toISOString() });
      return true;
    });
    if (!consumed) return NextResponse.json({ error: 'invalid_grant' }, { status: 400, headers: cors });
    const accessToken = signMcpToken({
      typ: 'access_token',
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      cid: payload.cid,
      clientId: payload.clientId,
      scopes: payload.scopes,
      exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour short-lived token
    });

    const refreshToken = signMcpToken({
      typ: 'refresh_token',
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      cid: payload.cid,
      clientId: payload.clientId,
      scopes: payload.scopes,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30, // 30 days
    });

    return NextResponse.json(
      {
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: refreshToken,
        scope: payload.scopes.join(' '),
      },
      { headers: cors }
    );
  }

  if (grantType === 'refresh_token') {
    const rt = params.refresh_token;
    const payload = rt ? verifyMcpToken(rt, 'refresh_token') : null;
    if (!payload) {
      return NextResponse.json({ error: 'invalid_grant' }, { status: 400, headers: cors });
    }
    const db = getAdminDb();
    const connection = db ? await db.collection('mcpConnections').doc(payload.cid).get() : null;
    if (!connection?.exists || connection.data()?.revokedAt || connection.data()?.userId !== payload.sub || params.client_id !== payload.clientId) {
      return NextResponse.json({ error: 'invalid_grant' }, { status: 400, headers: cors });
    }
    const accessToken = signMcpToken({
      typ: 'access_token',
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      cid: payload.cid,
      clientId: payload.clientId,
      scopes: payload.scopes,
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    return NextResponse.json(
      {
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: 3600,
        scope: payload.scopes.join(' '),
      },
      { headers: cors }
    );
  }

  return NextResponse.json({ error: 'unsupported_grant_type' }, { status: 400, headers: cors });
}

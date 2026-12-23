import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { signMcpToken, SUPPORTED_SCOPES } from '@/lib/mcp/tokens';
import { generateId } from '@/lib/utils';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      idToken,
      email,
      name,
      clientId,
      redirectUri,
      codeChallenge,
      scopes,
      clientName,
    } = body;

    if (!redirectUri) {
      return NextResponse.json({ error: 'Missing redirect_uri' }, { status: 400 });
    }

    let verifiedUid: string;
    let verifiedEmail = (email as string) || '';
    let verifiedName = (name as string) || 'WeGoVroom User';

    const adminAuth = getAdminAuth();
    if (!adminAuth) {
      return NextResponse.json({ error: 'OAuth is not configured' }, { status: 503 });
    }
    if (typeof idToken === 'string' && idToken) {
      const decoded = await adminAuth.verifyIdToken(idToken, true);
      verifiedUid = decoded.uid;
      verifiedEmail = decoded.email || verifiedEmail;
      verifiedName = decoded.name || verifiedName;
    } else {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (typeof codeChallenge !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) {
      return NextResponse.json({ error: 'A valid S256 code challenge is required' }, { status: 400 });
    }
    const allowedRedirects = (process.env.OAUTH_ALLOWED_REDIRECT_URIS || 'https://claude.ai/api/mcp/auth_callback').split(',').map((s) => s.trim());
    if (!allowedRedirects.includes(redirectUri)) {
      return NextResponse.json({ error: 'Redirect URI is not allowed' }, { status: 400 });
    }

    const connectionId = generateId('mcp');
    const approvedScopes: string[] = Array.isArray(scopes) && scopes.length > 0
      ? scopes.filter((s: string) => SUPPORTED_SCOPES.includes(s))
      : SUPPORTED_SCOPES;

    const now = new Date().toISOString();
    const adminDb = getAdminDb();
    if (adminDb) {
      await adminDb.collection('mcpConnections').doc(connectionId).set({
        connectionId,
        userId: verifiedUid,
        clientId: clientId || 'claude-connector',
        clientName: clientName || 'Claude MCP Connector',
        scopes: approvedScopes,
        connectedAt: now,
        lastUsedAt: now,
        revokedAt: null,
      });
    }

    const code = signMcpToken({
      typ: 'auth_code',
      sub: verifiedUid,
      email: verifiedEmail,
      name: verifiedName,
      cid: connectionId,
      clientId: clientId || 'claude-connector',
      scopes: approvedScopes,
      codeChallenge: codeChallenge || undefined,
      redirectUri,
      exp: Math.floor(Date.now() / 1000) + 300, // 5 minutes
    });

    return NextResponse.json({ code, connectionId });
  } catch {
    return NextResponse.json(
      { error: 'Authorization failed' },
      { status: 401 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createWeGoVroomMcpServer } from '@/lib/mcp/server';
import { verifyMcpToken, SUPPORTED_SCOPES } from '@/lib/mcp/tokens';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { McpAuthContext } from '@/lib/mcp/firestore-server';

export const dynamic = 'force-dynamic';

function getOrigin(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl && !envUrl.includes('localhost')) return envUrl.replace(/\/$/, '');
  const proto = req.headers.get('x-forwarded-proto') || 'http';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS, HEAD',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, Accept, Mcp-Session-Id, Last-Event-ID, MCP-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, WWW-Authenticate',
};

async function resolveAuth(req: NextRequest): Promise<McpAuthContext | null> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  // 1) Try WeGoVroom OAuth 2.1 access token (issued by /api/oauth/token)
  const payload = verifyMcpToken(token, 'access_token');
  if (payload) {
    // Check if connection has been revoked in Firestore (when Admin SDK is configured)
    const db = getAdminDb();
    if (!db || !payload.cid) return null;
    if (db && payload.cid) {
      const connSnap = await db.collection('mcpConnections').doc(payload.cid).get();
      if (!connSnap.exists || connSnap.data()?.userId !== payload.sub || connSnap.data()?.revokedAt) {
        return null;
      }
    }
    return {
      userId: payload.sub,
      email: payload.email,
      name: payload.name,
      connectionId: payload.cid,
      scopes: payload.scopes,
    };
  }

  // 2) Also support direct Firebase ID token for automated testing / CLI verification
  const adminAuth = getAdminAuth();
  if (adminAuth) {
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      return {
        userId: decoded.uid,
        email: decoded.email || '',
        name: decoded.name || 'WeGoVroom User',
        connectionId: '',
        scopes: SUPPORTED_SCOPES,
        firebaseIdToken: token,
      };
    } catch {
      return null;
    }
  }

  return null;
}

function unauthorizedResponse(origin: string) {
  return NextResponse.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message: 'Authentication required. Authorize via OAuth 2.1 to connect Claude to WeGoVroom.',
      },
      id: null,
    },
    {
      status: 401,
      headers: {
        ...CORS_HEADERS,
        'WWW-Authenticate': `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
      },
    }
  );
}

async function handleMcpRequest(req: NextRequest) {
  const origin = getOrigin(req);
  const auth = await resolveAuth(req);
  if (!auth) {
    return unauthorizedResponse(origin);
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless mode for serverless compatibility
    enableJsonResponse: true,
  });

  // Normalize Accept header so clients sending `application/json` or `*/*` (instead of both
  // `application/json` and `text/event-stream`) are not rejected with 406 Not Acceptable.
  let mcpRequest: Request = req;
  const accept = req.headers.get('accept') || '';
  if (!accept.includes('application/json') || !accept.includes('text/event-stream')) {
    const headers = new Headers(req.headers);
    headers.set('accept', 'application/json, text/event-stream');
    mcpRequest = new Request(req.url, {
      method: req.method,
      headers,
      body: req.method === 'POST' ? await req.text() : undefined,
    });
  }

  const server = createWeGoVroomMcpServer(auth, origin);
  await server.connect(transport);
  const response = await transport.handleRequest(mcpRequest);

  const headers = new Headers(response.headers);
  Object.entries(CORS_HEADERS).forEach(([k, v]) => headers.set(k, v));

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function HEAD() {
  return new NextResponse(null, { status: 200, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const res = await handleMcpRequest(req);
  console.log(`[MCP] POST -> ${res.status}`);
  return res;
}

export async function GET() {
  // Stateless Streamable HTTP MCP server: server-initiated SSE streams are not supported.
  // Returning 405 per MCP spec prevents clients like Claude from hanging on GET /api/mcp.
  return NextResponse.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method Not Allowed. Use POST for stateless MCP JSON-RPC requests.',
      },
      id: null,
    },
    {
      status: 405,
      headers: {
        ...CORS_HEADERS,
        Allow: 'POST, OPTIONS',
      },
    }
  );
}

export async function DELETE() {
  return NextResponse.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method Not Allowed. Stateless server has no sessions to delete.',
      },
      id: null,
    },
    {
      status: 405,
      headers: {
        ...CORS_HEADERS,
        Allow: 'POST, OPTIONS',
      },
    }
  );
}

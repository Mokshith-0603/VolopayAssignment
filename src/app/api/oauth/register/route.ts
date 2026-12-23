import { NextRequest, NextResponse } from 'next/server';
import { generateId } from '@/lib/utils';

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const clientId = generateId('claude_client');
  return NextResponse.json(
    {
      client_id: clientId,
      client_name: body.client_name || 'Claude Custom Connector',
      redirect_uris: body.redirect_uris || [],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    },
    {
      status: 201,
      headers: { 'Access-Control-Allow-Origin': '*' },
    }
  );
}

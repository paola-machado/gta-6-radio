import { NextResponse, type NextRequest } from 'next/server';
import { getLocalhostUrl } from './lib/local-address.ts';
import { createSecurityPolicy } from './lib/security-policy.ts';

const policyHeader = 'Content-Security-Policy';

export function proxy(request: NextRequest) {
  const localhostUrl = getLocalhostUrl(request.headers.get('host'));
  // YouTube refuses songs on 127.0.0.1, and Next turns a normal redirect to localhost into a loop.
  if (localhostUrl) return new NextResponse(null, { headers: { Refresh: `0; url=${localhostUrl}` } });

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = createSecurityPolicy(nonce, process.env.NODE_ENV === 'development');
  const headers = new Headers(request.headers);
  headers.set(policyHeader, policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(policyHeader, policy);
  return response;
}

export const config = { matcher: '/((?!_next/static).*)' };

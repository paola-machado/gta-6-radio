import { NextResponse, type NextRequest } from 'next/server';
import { createSecurityPolicy } from './lib/security-policy.ts';

const policyHeader = 'Content-Security-Policy';

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = createSecurityPolicy(nonce, process.env.NODE_ENV === 'development');
  const headers = new Headers(request.headers);
  headers.set(policyHeader, policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(policyHeader, policy);
  return response;
}

export const config = { matcher: '/((?!_next/static).*)' };

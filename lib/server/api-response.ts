import { NextResponse } from 'next/server';
import { CACHE_TTL } from '@/lib/constants';
import { DailyBudgetExceededError, InatApiError, InatRateLimitError } from '@/lib/inat/client';

/** JSON response with a short public cache lifetime. */
export function jsonOk(body: unknown): NextResponse {
  return NextResponse.json(body, {
    headers: { 'Cache-Control': `public, max-age=${CACHE_TTL.HTTP_MAX_AGE}` },
  });
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Map upstream failures to HTTP responses. Logs only the error type/status:
 * never request parameters, which can contain user coordinates.
 */
export function upstreamError(route: string, error: unknown): NextResponse {
  if (error instanceof InatRateLimitError) {
    console.warn(`[${route}] iNaturalist rate limited (429)`);
    return jsonError(error.message, 429);
  }
  if (error instanceof DailyBudgetExceededError) {
    console.warn(`[${route}] daily iNaturalist request budget exhausted`);
    return jsonError(error.message, 503);
  }
  if (error instanceof InatApiError) {
    console.error(`[${route}] iNaturalist HTTP ${error.status}`);
    return jsonError(`iNaturalist API error (HTTP ${error.status})`, 502);
  }
  console.error(`[${route}] upstream failure: ${error instanceof Error ? error.name : 'unknown'}`);
  return jsonError('Failed to reach iNaturalist', 502);
}

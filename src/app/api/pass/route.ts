/**
 * POST /api/pass  { code }  → { ok: true }
 *   Shows an event pass code (src/server/guard/pass.ts). The right code gives this browser a seat, as a cookie only
 *   this site's API reads, so its model calls are counted on their own and not with everyone on the same Wi-Fi.
 *   403 forbidden for a wrong code, a pass that is not set or is over, or when today's seats are all taken. The
 *   workspace carries on either way: without a seat the usual limits apply.
 */
import { z } from 'zod';
import { createLimiter, lightLimitsFrom, visitorOf } from '@/server/guard/limits';
import { parseBody, refuse, refuseCrossSite, refuseVerdict } from '@/server/guard/http';
import { isPassCode, seatCookie, seatOf, seats } from '@/server/guard/pass';
import { withRequestLog } from '@/server/log';

export const runtime = 'nodejs';

const Body = z.object({ code: z.string().min(1).max(200) });

/** A code is typed once per phone, so a few tries a minute from one address is plenty, and guessing gets nowhere. */
const tries = createLimiter();
const tryLimits = () => ({ ...lightLimitsFrom(), perMinute: 30, globalPerMinute: 120 });

async function post(request: Request) {
  const foreign = refuseCrossSite(request);
  if (foreign) return foreign;
  // counted by address on purpose: a seat must not buy more guesses
  const verdict = tries.take(visitorOf(request).slice(0, 64), tryLimits());
  if (!verdict.ok) return refuseVerdict(verdict);
  const body = await parseBody(request, Body, 2000);
  if (!body.ok) return body.response;
  if (!isPassCode(body.data.code)) return refuse(403, 'forbidden', 'That pass is not valid here.');
  const headers: Record<string, string> = { 'cache-control': 'no-store' };
  // a browser that already has a seat keeps it, so opening the link twice does not use up two
  if (!seatOf(request)) {
    const seat = seats.issue();
    if (!seat) return refuse(403, 'forbidden', 'Every seat for this pass is taken today.');
    headers['set-cookie'] = seatCookie(seat);
  }
  return Response.json({ ok: true }, { headers });
}

export const POST = withRequestLog('pass', post);

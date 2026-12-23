/**
 * The event pass: a room of people on one Wi-Fi each get a seat, counted on its own with the event's limits, while
 * everyone without a seat keeps the usual limits. The mock model answers.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as pass } from '@/app/api/pass/route';
import { POST as llm } from '@/app/api/llm/route';
import { GET as health } from '@/app/api/health/route';
import { visitorKey } from '@/server/guard/http';
import { createLimiter, limitsFrom } from '@/server/guard/limits';
import { SEAT_COOKIE, createSeats, isPassCode, limitsFor, passFrom, seatCookie, seatOf } from '@/server/guard/pass';
import { recordUsage, resetUsageTotals, chargeTo } from '@/server/llm/usage';

const CODE = 'made-up-room-pass';
const ENV = { EVENT_PASS: CODE };
const GOOD =
  'You are the Researcher agent on Turnkey, a line of agents that builds small record-keeping web apps (tables, roles, one status workflow, screens) from one sentence. Code checks your answer and sends it back if it fails, so follow the format exactly. Reply with ONE JSON object and nothing else: no prose, no code fences.\n\nREQUEST: "a clinic"';

let n = 0;
const ip = () => `10.88.${Math.floor(n / 250)}.${(n++ % 250) + 1}`;
const req = (url: string, who: string, body: unknown, cookie?: string) =>
  new Request('http://localhost' + url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': who, host: 'localhost', ...(cookie ? { cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const seatFrom = (res: Response) => (res.headers.get('set-cookie') || '').split(';')[0];
const withSeat = (cookie: string, who = '10.0.0.1') => req('/api/llm', who, undefined, cookie);

beforeEach(() => {
  resetUsageTotals();
  vi.stubEnv('LLM_PROVIDER', 'mock');
  vi.stubEnv('LLM_LOG_USAGE', '0');
});
afterEach(() => vi.unstubAllEnvs());

describe('the pass itself', () => {
  it('is off with no code, a short code, a time that is over or a time that cannot be read', () => {
    expect(passFrom({})).toBeNull();
    expect(passFrom({ EVENT_PASS: 'short' })).toBeNull();
    expect(passFrom({ EVENT_PASS: CODE, EVENT_PASS_UNTIL: '2026-01-01T00:00:00Z' }, Date.parse('2026-06-01T00:00:00Z'))).toBeNull();
    expect(passFrom({ EVENT_PASS: CODE, EVENT_PASS_UNTIL: 'next week' })).toBeNull();
    expect(passFrom({ EVENT_PASS: CODE, EVENT_PASS_UNTIL: '2026-07-01T00:00:00Z' }, Date.parse('2026-06-01T00:00:00Z'))?.seats).toBe(40);
  });

  it('knows its code and nothing else', () => {
    expect(isPassCode(CODE, ENV)).toBe(true);
    expect(isPassCode(CODE + 'x', ENV)).toBe(false);
    expect(isPassCode('', ENV)).toBe(false);
    expect(isPassCode(CODE, {})).toBe(false);
  });

  it('hands out a limited number of seats a day and starts again the next day', () => {
    let t = Date.parse('2026-06-01T10:00:00Z');
    const s = createSeats(() => t);
    const env = { ...ENV, EVENT_SEATS: '2' };
    expect(s.issue(env)).toMatch(/^[a-f0-9]{16}\.[\w-]{32}$/);
    expect(s.issue(env)).not.toBeNull();
    expect(s.issue(env)).toBeNull();
    t += 86_400_000;
    expect(s.issue(env)).not.toBeNull();
    expect(createSeats().issue({})).toBeNull();
  });

  it('accepts only a seat its own code signed', () => {
    const seat = createSeats().issue(ENV)!;
    const cookie = SEAT_COOKIE + '=' + seat;
    expect(seatOf(withSeat(cookie), ENV)).toBe(seat.split('.')[0]);
    expect(seatOf(withSeat('other=1; ' + cookie), ENV)).toBe(seat.split('.')[0]);
    // another code, no code, a changed seat number, no cookie
    expect(seatOf(withSeat(cookie), { EVENT_PASS: 'another-made-up-pass' })).toBeNull();
    expect(seatOf(withSeat(cookie), {})).toBeNull();
    expect(seatOf(withSeat(SEAT_COOKIE + '=' + '0'.repeat(16) + '.' + seat.split('.')[1]), ENV)).toBeNull();
    expect(seatOf(req('/api/llm', '10.0.0.1', undefined), ENV)).toBeNull();
  });

  it('writes a cookie no script can read, that ends with the pass', () => {
    const now = Date.parse('2026-06-01T10:00:00Z');
    const c = seatCookie('abc', { ...ENV, EVENT_PASS_UNTIL: '2026-06-01T11:00:00Z' }, now);
    expect(c).toContain('HttpOnly');
    expect(c).toContain('Secure');
    expect(c).toContain('SameSite=Lax');
    expect(c).toContain('Max-Age=3600');
    expect(seatCookie('abc', ENV, now)).toContain('Max-Age=86400');
    expect(c).not.toContain(CODE);
  });
});

describe('limits for a seat', () => {
  it('counts two phones on one address apart, and leaves everyone else on the usual limits', () => {
    vi.stubEnv('EVENT_PASS', CODE);
    const s = createSeats();
    const a = withSeat(SEAT_COOKIE + '=' + s.issue()),
      b = withSeat(SEAT_COOKIE + '=' + s.issue()),
      none = withSeat('');
    expect(visitorKey(a)).toMatch(/^seat:/);
    expect(visitorKey(a)).not.toBe(visitorKey(b));
    expect(visitorKey(none)).toBe('10.0.0.1');
    const usual = limitsFrom(),
      event = limitsFor(a);
    expect(limitsFor(none)).toEqual(usual);
    expect(event.visitorDailySpendUsd).toBe(1);
    expect(event.dailySpendUsd).toBe(20);
    expect(event.globalPerMinute).toBe(300);
    expect(event.perMinute).toBe(30);
    expect(event.maxPromptChars).toBe(usual.maxPromptChars);
  });

  it('keeps serving seats after the public allowance is spent, up to the event allowance and each seat up to its own', () => {
    vi.stubEnv('EVENT_PASS', CODE);
    const s = createSeats();
    const a = withSeat(SEAT_COOKIE + '=' + s.issue()),
      b = withSeat(SEAT_COOKIE + '=' + s.issue()),
      none = withSeat('');
    const spend = (who: string, usd: number) =>
      chargeTo(who, () =>
        recordUsage(
          { provider: 't', model: 'm', tier: 'default', effort: 'low', usage: { input: 1, output: 1, costUsd: usd }, ms: 1 },
          { LLM_LOG_USAGE: '0' },
        ),
      );
    const l = createLimiter();
    spend('someone', 5.5); // the public day is over
    expect(l.take(visitorKey(none), limitsFor(none)).ok).toBe(false);
    expect(l.take(visitorKey(a), limitsFor(a)).ok).toBe(true);
    spend(visitorKey(a), 1); // this seat's own share is gone, the next seat's is not
    expect(l.take(visitorKey(a), limitsFor(a)).ok).toBe(false);
    expect(l.take(visitorKey(b), limitsFor(b)).ok).toBe(true);
    spend('someone', 14); // the event allowance is gone too
    expect(l.take(visitorKey(b), limitsFor(b)).ok).toBe(false);
  });
});

describe('POST /api/pass', () => {
  it('gives a seat for the right code, once per browser, and the seat works on a model route', async () => {
    vi.stubEnv('EVENT_PASS', CODE);
    const who = ip();
    const res = await pass(req('/api/pass', who, { code: CODE }), undefined as never);
    expect(res.status).toBe(200);
    const cookie = seatFrom(res);
    expect(cookie).toMatch(new RegExp('^' + SEAT_COOKIE + '='));
    expect(JSON.stringify(await res.json())).not.toContain(CODE);
    // the same browser again: still fine, and no second seat
    const again = await pass(req('/api/pass', who, { code: CODE }, cookie), undefined as never);
    expect(again.status).toBe(200);
    expect(again.headers.get('set-cookie')).toBeNull();
    const h = (await (await health(req('/api/health', who, undefined, cookie), undefined as never)).json()) as { pass: unknown };
    expect(h.pass).toEqual({ open: true, seat: true });
    expect(JSON.stringify(h)).not.toContain(CODE);
    const answer = await llm(req('/api/llm', who, { prompt: GOOD }, cookie), undefined as never);
    expect(answer.status).toBe(200);
    await answer.text();
  });

  it('refuses a wrong code, a missing pass, another site and a body that is not a code', async () => {
    const who = ip();
    expect((await pass(req('/api/pass', who, { code: CODE }), undefined as never)).status).toBe(403);
    vi.stubEnv('EVENT_PASS', CODE);
    const wrong = await pass(req('/api/pass', who, { code: 'not-the-pass' }), undefined as never);
    expect(wrong.status).toBe(403);
    expect(wrong.headers.get('set-cookie')).toBeNull();
    expect((await pass(req('/api/pass', who, { nope: 1 }), undefined as never)).status).toBe(400);
    const foreign = req('/api/pass', who, { code: CODE });
    foreign.headers.set('sec-fetch-site', 'cross-site');
    expect((await pass(foreign, undefined as never)).status).toBe(403);
    const h = (await (await health(req('/api/health', who, undefined), undefined as never)).json()) as { pass: unknown };
    expect(h.pass).toEqual({ open: true, seat: false });
  });

  it('stops guesses from one address after a few tries', async () => {
    vi.stubEnv('EVENT_PASS', CODE);
    const who = ip();
    let last = 0;
    for (let i = 0; i < 31; i++) last = (await pass(req('/api/pass', who, { code: 'guess-number-' + i }), undefined as never)).status;
    expect(last).toBe(429);
  });
});

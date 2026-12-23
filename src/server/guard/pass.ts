/**
 * An event pass: for a room of people who open Turnkey together, such as an audience asked to build an app each.
 *
 * Visitors are told apart by address, so a room on one Wi-Fi counts as a single visitor and would share one visitor's
 * per-minute limit and one visitor's share of the day. A pass fixes that for the room only. The owner sets a code on
 * the server and hands out a link that carries it (`/start?pass=<code>`). A browser that shows the code is given a
 * seat: a signed cookie. Requests with a seat are counted per seat, not per address, and get the event's limits.
 * Everyone else keeps the usual limits, and with no code set nothing here does anything.
 *
 *   EVENT_PASS               the code. Off when unset or shorter than 8 characters.
 *   EVENT_PASS_UNTIL         a date and time (ISO 8601) after which the pass stops working, so a forgotten code
 *                            cannot stay open. Optional.
 *   EVENT_SEATS              seats handed out per day and server instance             (default 40)
 *   EVENT_SEAT_SPEND_USD     dollars one seat may spend per day                        (default 1)
 *   EVENT_DAILY_SPEND_USD    dollars everyone together may spend on a day while seats are still served
 *                            (default 20). Visitors without a seat still stop at LLM_DAILY_SPEND_USD.
 *   EVENT_RATE_PER_MINUTE    calls per seat per minute                                 (default 30)
 *   EVENT_GLOBAL_PER_MINUTE  calls from everyone per minute while seats are still served (default 300)
 *   EVENT_DAILY_CALL_CAP     calls from everyone per day while seats are still served  (default 5000)
 *
 * The cookie holds a random seat number and its signature under the code, never the code itself. Changing or
 * removing the code makes every seat worthless at once. Seats are counted in memory, like the other limits: a brake,
 * not an exact meter. The spend limit on the key itself is the hard stop.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { limitsFrom, visitorOf } from './limits';

type Env = Record<string, string | undefined>;

export const SEAT_COOKIE = 'tk_seat';
const MIN_CODE = 8;
const DAY = 86_400_000;

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** The pass as the server's settings give it, or null when none is set or its time is over. */
export function passFrom(env: Env = process.env, now: number = Date.now()) {
  const code = (env.EVENT_PASS || '').trim();
  if (code.length < MIN_CODE) return null;
  const until = env.EVENT_PASS_UNTIL ? Date.parse(env.EVENT_PASS_UNTIL) : NaN;
  // a date that cannot be read closes the pass: better a pass that does not work than one that never ends
  if (env.EVENT_PASS_UNTIL && !(until > now)) return null;
  return {
    code,
    until: Number.isFinite(until) ? until : null,
    seats: num(env.EVENT_SEATS, 40),
    seatSpendUsd: num(env.EVENT_SEAT_SPEND_USD, 1),
    dailySpendUsd: num(env.EVENT_DAILY_SPEND_USD, 20),
    perMinute: num(env.EVENT_RATE_PER_MINUTE, 30),
    globalPerMinute: num(env.EVENT_GLOBAL_PER_MINUTE, 300),
    dailyCap: num(env.EVENT_DAILY_CALL_CAP, 5000),
  };
}

const sign = (code: string, id: string) =>
  createHmac('sha256', code)
    .update('seat:' + id)
    .digest('base64url')
    .slice(0, 32);
const same = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** True when `given` is the pass code. Compared in constant time, so the answer's timing says nothing about the code. */
export function isPassCode(given: string, env: Env = process.env, now: number = Date.now()): boolean {
  const pass = passFrom(env, now);
  if (!pass) return false;
  const digest = (s: string) => createHmac('sha256', 'pass').update(s).digest();
  return timingSafeEqual(digest(given), digest(pass.code));
}

/** How many seats one server instance handed out today. */
export function createSeats(now: () => number = Date.now, random: () => string = () => randomBytes(8).toString('hex')) {
  let day = 0,
    given = 0;
  return {
    /** A new seat's cookie value, or null when today's seats are all taken or no pass is set. */
    issue(env: Env = process.env): string | null {
      const t = now(),
        pass = passFrom(env, t);
      if (!pass) return null;
      const today = t - (t % DAY);
      if (today !== day) {
        day = today;
        given = 0;
      }
      if (given >= pass.seats) return null;
      given++;
      const id = random();
      return id + '.' + sign(pass.code, id);
    },
    given: () => given,
  };
}
export const seats = createSeats();

function cookie(request: Request, name: string): string {
  const all = request.headers.get('cookie') || '';
  for (const part of all.split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return '';
}

/** The seat this request sits in, or null: no pass set, no cookie, or a cookie the current code did not sign. */
export function seatOf(request: Request, env: Env = process.env, now: number = Date.now()): string | null {
  const pass = passFrom(env, now);
  if (!pass) return null;
  const m = /^([a-f0-9]{16})\.([A-Za-z0-9_-]{32})$/.exec(cookie(request, SEAT_COOKIE));
  return m && same(m[2], sign(pass.code, m[1])) ? m[1] : null;
}

/** The `Set-Cookie` line for a seat. Only this site's API reads it, and no script can. */
export function seatCookie(value: string, env: Env = process.env, now: number = Date.now()): string {
  const pass = passFrom(env, now);
  const left = pass?.until ? Math.floor((pass.until - now) / 1000) : DAY / 1000;
  const maxAge = Math.max(60, Math.min(left, DAY / 1000));
  return `${SEAT_COOKIE}=${value}; Path=/api; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

/** Who a request is counted as: its seat when it has one, else its address. */
export function whoOf(request: Request, env: Env = process.env): string {
  const seat = seatOf(request, env);
  return seat ? 'seat:' + seat : visitorOf(request);
}

/** The limits a request runs under: the event's for a seat, the usual ones for everyone else. */
export function limitsFor(request: Request, env: Env = process.env) {
  const base = limitsFrom(env),
    pass = seatOf(request, env) ? passFrom(env) : null;
  if (!pass) return base;
  return {
    ...base,
    perMinute: Math.max(base.perMinute, pass.perMinute),
    globalPerMinute: Math.max(base.globalPerMinute, pass.globalPerMinute),
    dailyCap: Math.max(base.dailyCap, pass.dailyCap),
    dailySpendUsd: Math.max(base.dailySpendUsd, pass.dailySpendUsd),
    visitorDailySpendUsd: pass.seatSpendUsd,
  };
}

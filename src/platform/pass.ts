// An event pass, browser side. A link handed to a room of people can carry a pass (`/start?pass=<code>`). Showing it
// to this site's own route gives this browser a seat, so its model calls are counted on their own and not together
// with everyone on the same Wi-Fi (src/server/guard/pass.ts). A wrong or missing pass changes nothing here: the
// usual limits apply. The code is taken out of the address either way, so it is not left in a shared screenshot.

let shown: Promise<boolean> | null = null;

/** Shows the pass in the address, once. Resolves to whether this browser now has a seat; never rejects. */
export function showPass(fetcher: typeof fetch = fetch): Promise<boolean> {
  if (shown) return shown;
  let code = '';
  try {
    const q = new URLSearchParams(location.search);
    code = (q.get('pass') || '').slice(0, 200);
    if (q.has('pass')) {
      q.delete('pass');
      const rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }
  } catch {
    // the address cannot be read or changed: carry on without a pass
  }
  shown = code
    ? fetcher('/api/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }).then(
        (r) => r.ok,
        () => false,
      )
    : Promise.resolve(false);
  return shown;
}

/** For tests: forget that a pass was shown. */
export function resetPass() {
  shown = null;
}

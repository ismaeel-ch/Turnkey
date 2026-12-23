# The start page and the event pass

For a talk where the audience builds an app each, on their own phones, before or while someone presents.

## The start page

`/start` is one screen for someone who has never seen Turnkey: pick a team (HR, Finance, Engineering, Sales,
Operations, Something else), say what you need in a sentence or tap one of three ideas, press **Build my app**. It
goes straight to the questions and the plan in the demo account, with no account form and no tour.

- The model builds from the person's own words. The sentence it reads names the team when the person did not.
- If no model can be reached, the closest saved build stands in and a line says so. For a sentence that matches no
  saved build well, it is the one for the team: leave requests for HR, expenses for Finance, the sprint board for
  Engineering, the bidding desk for Sales, the helpdesk for Operations.
- If the model says it is busy during a build, the build waits and asks again (after 8 and then 20 seconds) before it
  stops. A build that does stop shows why, with **Use Demo instead** and **Run again**, above its steps.

Code: `src/shared/start.ts` (teams and ideas), `src/workspace/start-ui.tsx` (the screen), `src/app/(workspace)/start`.

## The event pass

Visitors are counted by address, so a room on one Wi-Fi is one visitor: one per-minute limit and one share of the
day between them. A pass gives each browser in the room a seat of its own.

1. In Vercel, set `EVENT_PASS` to a made-up code of at least 8 characters and `EVENT_PASS_UNTIL` to the end of the
   event, then deploy again (a new variable needs a new deployment).
2. Hand out `https://<site>/start?pass=<code>`, for example as a QR code.
3. Afterwards, remove `EVENT_PASS`. With `EVENT_PASS_UNTIL` set it stops by itself.

`/api/health` shows `pass: { open, seat }`: whether a pass is open, and whether the browser asking holds a seat.
It never shows the code.

| Variable                  | Default | What it limits                                                            |
| ------------------------- | ------- | ------------------------------------------------------------------------- |
| `EVENT_SEATS`             | 40      | seats handed out per day                                                  |
| `EVENT_SEAT_SPEND_USD`    | 1       | dollars one seat may spend per day (a build costs about $0.07 to $0.25)   |
| `EVENT_DAILY_SPEND_USD`   | 20      | dollars everyone together may spend that day while seats are still served |
| `EVENT_RATE_PER_MINUTE`   | 30      | calls per seat per minute                                                 |
| `EVENT_GLOBAL_PER_MINUTE` | 300     | calls from everyone per minute while seats are still served               |
| `EVENT_DAILY_CALL_CAP`    | 5000    | calls from everyone per day while seats are still served                  |

Visitors without a seat keep the usual limits (`SECURITY.md`), so the public site is no more open than before.
The counters are in memory per server instance, like the other limits. The hard stop is the spend limit on the key
itself, and the key's own rate limits at the model provider still apply to the whole room: check them before the day.

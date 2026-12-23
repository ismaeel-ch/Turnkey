import { useEffect, useLayoutEffect } from 'react';
import { showPass } from '@/platform/pass';
import { START_TEAMS, startSentence, startTeam } from '@/shared/start';
import { CARDS, matchTemplate } from './catalog';
import { BRAND, S, U, commit, cx, liveKnown, notify, online, openTab, str, toast } from './core';
import { beginInterview } from './interview';
import { Btn, Icon, Logo, MBar, Spinner, Textarea } from './ui';

/* ===== The start page (/start) =====
   One screen for someone who was handed a link: pick a team, say what you need, "Build my app". It then goes straight
   to the questions and the plan on Home, in the demo account, with no account form and no tour. The model builds from
   their own words when it can be reached; when it cannot, the closest saved build stands in (for a sentence none
   matches, the one for their team) and a line says so. Loaded only when the address is /start. */

/**
 * "Build my app". `enter` signs the visitor in to the demo account if this browser has none yet and resolves once
 * apps can be built. The answer to "is there a model" and the pass in the address are waited for too, so the first
 * model call is neither given to a saved build by mistake nor counted with everyone else on the same Wi-Fi.
 */
export async function buildFromStart(enter: () => Promise<void>) {
  const f = U.start;
  if (!f || f.busy) return;
  const text = str(f.text);
  if (!text) {
    f.note = 'Say what you need in one sentence first, or tap an idea.';
    return notify();
  }
  f.busy = true;
  f.note = '';
  notify();
  await Promise.all([enter(), liveKnown(), showPass()]);
  const team = startTeam(f.team);
  U.start = null;
  try {
    history.replaceState(null, '', '/');
  } catch {
    // the address could not be changed: leave it
  }
  openTab(null);
  U.home.fallback = team.fallback;
  if (U.live === 'ready' && online()) {
    S.settings.demo = false;
    commit();
    beginInterview(startSentence(team.id, text), null);
    return;
  }
  // no model to call right now: a saved build stands in, and the visitor is told so
  S.settings.demo = true;
  // one shared word is a weak match, so the team's own saved build wins unless the sentence says more
  const tpl = matchTemplate(text, team.fallback ? 2 : 1) || team.fallback;
  if (tpl && CARDS[tpl]) {
    commit();
    toast('The model cannot be reached right now, so this is the closest ready-made app. It works the same way.', 'info', 8000);
    beginInterview(CARDS[tpl].sentence, tpl);
  } else {
    U.home.text = text;
    U.home.note = 'The model cannot be reached right now, and no ready-made app matches that sentence. Pick one below.';
    commit();
  }
}

export function StartScreen({ enter, shown }: { enter: () => Promise<void>; shown: () => void }) {
  // once this screen is up, the rest of Turnkey loads behind it
  useLayoutEffect(shown, [shown]);
  useEffect(() => void showPass(), []);
  const f = U.start;
  if (!f) return null;
  const team = startTeam(f.team);
  const set = (patch: Partial<typeof f>) => {
    Object.assign(f, patch, { note: '' });
    notify();
  };
  return (
    <main className="start">
      <div className="start-in">
        <div className="row start-brand">
          <Logo size={28} />
          <strong className="t-sub1">{BRAND.name}</strong>
        </div>
        <h1 className="t-title1">Build your own app in about two minutes</h1>
        <p className="lead muted">
          Pick your team and say what you need in plain words. A team of AI agents asks a few short questions, shows you a plan and builds a
          working app. No sign-up and no code.
        </p>
        <section className="start-sec" aria-labelledby="start-team-h">
          <h2 className="t-sub2 row" id="start-team-h">
            <span className="how-n">1</span>
            Pick your team
          </h2>
          <div className="start-teams">
            {START_TEAMS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={cx('choice start-team', f.team === t.id && 'on')}
                data-team={t.id}
                aria-pressed={f.team === t.id}
                disabled={f.busy}
                onClick={() => set({ team: t.id })}
              >
                <span className={'tpl-ic sm acc-' + t.accent}>
                  <Icon n={t.icon} />
                </span>
                <strong>{t.name}</strong>
              </button>
            ))}
          </div>
        </section>
        <section className="start-sec" aria-labelledby="start-text-h">
          <h2 className="t-sub2 row" id="start-text-h">
            <span className="how-n">2</span>
            Say what you need
          </h2>
          <Textarea
            native
            className="textarea"
            id="start-text"
            rows={4}
            aria-labelledby="start-text-h"
            placeholder={'One sentence is enough. For example: ' + team.ideas[0].sentence}
            value={f.text}
            disabled={f.busy}
            onInput={(e) => set({ text: e.currentTarget.value })}
          />
          <div className="start-ideas">
            <span className="t-cap muted" id="start-ideas-h">
              Or start from an idea
            </span>
            <div className="chips" role="group" aria-labelledby="start-ideas-h">
              {team.ideas.map((i) => (
                <button
                  key={i.label}
                  type="button"
                  className={cx('chip', f.text === i.sentence && 'on')}
                  aria-pressed={f.text === i.sentence}
                  disabled={f.busy}
                  onClick={() => set({ text: i.sentence })}
                >
                  {i.label}
                </button>
              ))}
            </div>
          </div>
        </section>
        {f.note && <MBar tone="warning">{f.note}</MBar>}
        <Btn className="btn primary start-go" id="start-go" disabled={f.busy} onClick={() => void buildFromStart(enter)}>
          {f.busy ? (
            <>
              <Spinner />
              Opening Turnkey
            </>
          ) : (
            <>
              Build my app
              <Icon n="arrowRight" />
            </>
          )}
        </Btn>
        <p className="t-cap muted start-note">
          Next come a few short questions and a plan you approve. The build then takes one to three minutes. People and records in the app
          are made up, and the app is kept in this browser.
        </p>
      </div>
    </main>
  );
}

import type { FormEvent, Ref } from 'react';
import type { AppAction, AppDef, BackedDef, AppTable, AppUser, ColumnDef, Row, Screen, StoredRow, TableDef } from '@/shared/types/app';
import type { AppRecord, Dict, Pane, PaneForm, RecordRef, Stage, Walk } from '@/shared/types/workspace';
import { BRAND, U, arr, confirmBox, cx, initials, label, needNet, notify, online, openDialog, toast } from './core';
import { DBX, dbExists } from './db';
import { formSteps, missingIn, stepWithError, type FormStep } from './form-steps';
import { ACCENTS, accOf, apiCall, appUsers, colOf, roleName, tableOf, tourExec, type ApiResult } from './engine';
import { editBlocked, editFromCanvas } from './changes';
import { allConnectors, callConnector, connOn } from './connections';
import { REC } from './registry';
import { hasDemoData } from './demo-data';
import { DemoActions, DemoBar, DemoNote } from './demo-data-ui';
import { setDemoMark } from './demo-data';
import { DrawerBody, DrawerHeader, InlineDrawer } from '@fluentui/react-components';
import { Avatar, Btn, Empty, Field, Icon, Input, MBar, Menu, Proto, Select, Switch, Textarea, type MenuEntry, Tip } from './ui';
import { LayerMotion, PanelMotion } from './motion';
import { AppSheets, AppTabs, isCompact, useElWidth, type SoloItem } from './mobile';
import { Explorer } from './views-a';
import { Dash } from './views-b';
import { AppLogo } from './release';
import { isYear } from './viewspec';
import { FirstRun, FirstTour, guideMenu, replayFirstRun } from './firstrun';
import { roleLine, soleUser } from './onboarding';
import { SETTINGS_SCREEN, canOpenSettings, fmtOf, homeScreen } from './app-settings';
import { later } from './later';
import { isLocked } from './logic';
import { CalcMark, KeyNumbers, LineItems, Moves, StagePath, keyNumbers, movesFor } from './record-extras';

// Loaded the first time they are drawn, to keep them out of the first page load.
const TeamConsole = later(() => import('./room-ui'), 'TeamConsole');
const SettingsPage = later(() => import('./app-settings-ui'), 'SettingsPage');

/* ===== Turnkey prototype · runtime: draws a built app from its definition =====
   Nothing here is specific to one app. Tables, columns, roles, workflow, screens and layout all come from
   the definition the agents wrote, and every read or write goes through apiCall (the role-guarded backend). */
/** Menu entries a page that shows the app on its own adds to the user menu (back, about). */
export type SoloItems = SoloItem[];
/** The table a status column belongs to; only its name matters. */
type TableName = Pick<TableDef, 'name'>;
export const APICACHE = new Map<string, ApiResult>();
/** A GET through the role-guarded API, cached until the app's data or definition changes. */
export function fetchApi(app: AppRecord, user: AppUser, path: string, body?: Dict<unknown> | null, src?: string): ApiResult {
  const key = app.id + '|' + user.id + '|' + path + '|' + (body ? JSON.stringify(body) : '') + '|' + (DBX.ver[app.id] || 0) + '|' + app.rev;
  const hit = APICACHE.get(key);
  if (hit) return hit;
  if (APICACHE.size > 600) APICACHE.clear();
  const res = apiCall(app, user, 'GET', path, body, src || 'app');
  APICACHE.set(key, res);
  return res;
}
export const userName = (app: AppRecord, id: unknown) => {
  const u = appUsers(app).find((x) => x.id === id);
  return u ? u.name : id == null ? '' : 'User #' + id;
};
export const isStatusCol = (def: AppDef, t: TableName | null | undefined, c: ColumnDef | null | undefined) =>
  !!(c && t && def.process && def.process.table === t.name && def.process.column === c.name);
export const optLabel = (c: ColumnDef | null | undefined, v: unknown): string => (c && c.labels && c.labels[String(v)]) || label(v); // a choice may carry its own wording (PatentsView, arXiv)
export const stateLabel = (def: AppDef, t: TableName | null | undefined, c: ColumnDef | null | undefined, v: unknown): string => {
  if (isStatusCol(def, t, c)) {
    const s = def.process?.states.find((x) => x.id === v);
    if (s) return s.label;
  }
  return optLabel(c, v);
};
export const stateTone = (def: AppDef, t: TableName | null | undefined, c: ColumnDef | null | undefined, v: unknown): string => {
  if (isStatusCol(def, t, c)) {
    const s = def.process?.states.find((x) => x.id === v);
    if (s) return s.tone;
  }
  return 'neutral';
};
/** A value as the app shows it in text: dates written out, choices by their label, references by the record's name. */
export function cellText(app: AppRecord, user: AppUser, t: TableName, c: ColumnDef | null | undefined, v: unknown, depth?: number): string {
  if (v == null || v === '' || !c) return '';
  switch (c.type) {
    case 'date':
      return fmtOf(app.def).date(String(v));
    case 'datetime':
      return fmtOf(app.def).dateTime(String(v));
    case 'bool':
      return v ? 'Yes' : 'No';
    case 'money':
      return fmtOf(app.def).money(v);
    case 'number':
      return isYear(c) ? String(v) : fmtOf(app.def).num(v);
    case 'select':
      return stateLabel(app.def, t, c, v);
    case 'user':
      return userName(app, v);
    case 'ref': {
      const rt = tableOf(app.def, c.ref);
      if (!rt) return '#' + v;
      if ((depth || 0) > 1) return rt.one + ' #' + v;
      const res = fetchApi(app, user, '/api/' + c.ref),
        row = res.status === 200 ? (res.data as StoredRow[]).find((r) => r.id === v) : null;
      return row ? cellText(app, user, rt, colOf(rt, rt.title), row[rt.title], (depth || 0) + 1) || rt.one + ' #' + v : rt.one + ' #' + v;
    }
    default:
      return String(v);
  }
}
export const rowTitle = (app: AppRecord, user: AppUser, t: AppTable, row: Row, col?: string | null) =>
  cellText(app, user, t, colOf(t, col || t.title), row[col || t.title], 0) || t.one + ' #' + String(row.id);
export function Cell({ app, user, t, c, v }: { app: AppRecord; user: AppUser; t: TableName; c: ColumnDef; v: unknown }) {
  if (v == null || v === '') return <span className="muted">–</span>;
  if (c.type === 'select')
    return (
      <span className={cx('badge', isStatusCol(app.def, t, c) ? 'b-' + stateTone(app.def, t, c, v) : 'b-outline')}>
        {stateLabel(app.def, t, c, v)}
      </span>
    );
  if (c.type === 'user')
    return (
      <span className="who">
        <Avatar name={userName(app, v)} size="xs" />
        <span>{userName(app, v)}</span>
      </span>
    );
  return cellText(app, user, t, c, v, 0);
}
/* ---------- store actions: components change pane, form and walkthrough state only through these ---------- */
/** Changes one pane (who is signed in, the page, the open record or form) and redraws. */
export function patchPane(pane: Pane, patch: Partial<Pane>) {
  Object.assign(pane, patch);
  notify();
}
/** Opens one page of the app as another person, or the sign-in screen (`uid` null), with nothing open. */
export const signInAs = (pane: Pane, uid: number | null) =>
  patchPane(pane, { uid, screen: null, rec: null, form: null, sheet: null, guide: null });
/** Opens a record in the drawer. */
export const openRecord = (pane: Pane, table: string, id: number) => patchPane(pane, { rec: { table, id }, conn: null });
/** Fills in one field of a record form, clears that field's error and redraws. */
export function setField(f: PaneForm, name: string, v: unknown) {
  f.vals[name] = v;
  if (f.errs) delete f.errs[name];
  notify();
}
/** Changes a record form (values, errors, the record just created) and redraws. */
export function patchForm(f: PaneForm, patch: Partial<PaneForm>) {
  Object.assign(f, patch);
  notify();
}
/** The sign-in form of a pane, kept with the pane so typing survives a redraw. */
export function loginOf(pane: Pane) {
  return pane.login || (pane.login = { u: '', p: '', err: '', open: false });
}
/** A form screen's draft, kept with the pane per screen. */
export function draftOf(pane: Pane, key: string, table: string): PaneForm {
  const forms = pane.forms || (pane.forms = {});
  return forms[key] || (forms[key] = { table, id: null, vals: {}, errs: {}, done: null });
}
/** The form that edits one record, filled with its values. */
export function editForm(pane: Pane, t: AppTable, row: StoredRow) {
  const vals: Dict<unknown> = {};
  t.columns.forEach((c) => {
    vals[c.name] = row[c.name];
  });
  patchPane(pane, { form: { table: t.name, id: row.id, vals, errs: {} } });
}
export const newPane = (n: number): Pane => ({
  n,
  uid: null,
  screen: null,
  rec: null,
  form: null,
  forms: {},
  vs: {},
  ds: null,
  tf: null,
  login: null,
  conn: null,
});
export function stageOf(app: AppRecord): Stage {
  return (
    U.stage[app.id] ||
    (U.stage[app.id] = {
      split: false,
      panes: [newPane(0), newPane(1)],
      tour: null,
    })
  );
}
/** A menu without a divider at either end or two in a row. */
const tidyMenu = <T,>(items: (T | '-')[]) =>
  items.filter((x, i) => x !== '-' || (i > 0 && items[i - 1] !== '-' && items.slice(i + 1).some((y) => y !== '-')));
export function AppPane({
  app,
  pane,
  solo: given,
  quiet,
}: {
  app: AppRecord;
  pane: Pane;
  solo?: (SoloItem | null | false | undefined)[] | null;
  /** nobody is greeted: the builder is playing its walkthrough, or two versions are shown side by side */
  quiet?: boolean;
}) {
  const solo = (given || []).filter((x): x is SoloItem => !!x);
  const box = useElWidth(),
    compact = !pane.test && isCompact(box[1]);
  const def = app.def,
    users = appUsers(app),
    // an app with one kind of person has no sign-in screen: it opens as its first person
    only = soleUser(app, users),
    user = users.find((u) => u.id === pane.uid) || only || undefined;
  if (!def.screens.length || !users.length)
    return (
      <div className="app-empty">
        <Empty icon="layout" title="No screens yet" text="The app appears here when the Screen designer has laid out its screens." />
      </div>
    );
  if (!user) return <AppLogin app={app} pane={pane} users={users} solo={solo} />;
  const screens = def.screens.filter((s) => s.roles.includes(user.role)),
    // the people who run the app have one more page, Settings; a check's pane never opens it
    admin = !pane.test && canOpenSettings(def, user.role),
    inSet = admin && pane.screen === SETTINGS_SCREEN,
    // a person lands on the page chosen for them in Settings, or on their first
    scr = inSet ? undefined : screens.find((s) => s.id === pane.screen) || homeScreen(def, user.role, screens);
  const settings = () => patchPane(pane, { screen: SETTINGS_SCREEN, rec: null, form: null, sheet: null });
  const go = (id: string) => patchPane(pane, { screen: id, rec: null, form: null, sheet: null }),
    th = def.theme,
    navKind = ['top', 'rail'].includes(th.nav) ? th.nav : 'side';
  const swap = (u: AppUser | null) => signInAs(pane, u ? u.id : null);
  const nav = (cls: string) => (
    <nav className={'app-nav ' + cls} aria-label="Screens">
      {screens.map((s) => (
        // in the rail the name is tiny, so it is also the tip; beside a full row it would only cover the next one
        <Tip text={cls === 'rail' ? s.name : null} side="after" key={s.id}>
          <button
            className={cx('nav-i', scr && s.id === scr.id && 'on')}
            aria-current={scr && s.id === scr.id ? 'page' : undefined}
            onClick={() => go(s.id)}
          >
            <Icon n={s.icon || 'circle'} s={cls === 'rail' ? '20' : '16'} />
            <span>{s.name}</span>
          </button>
        </Tip>
      ))}
    </nav>
  );
  // the first-use guide stays in the person menu for good; a check's pane has none
  const guide = pane.test ? [] : guideMenu(app, user, pane);
  if (admin) guide.push({ label: 'Settings', icon: 'settings', on: settings });
  const items: (MenuEntry | '-')[] = tidyMenu<MenuEntry>([
    ...(users.length > 1
      ? [
          {
            head: true,
            label: 'Switch user',
          },
          ...users.map((u) => ({
            label: u.name,
            hint: roleName(def, u.role),
            check: u.id === user.id,
            on: () => swap(u),
          })),
        ]
      : []),
    '-',
    ...guide,
    '-',
    // with no sign-in screen there is nothing to sign out to
    ...(only ? [] : [{ label: 'Sign out', icon: 'signOut', on: () => swap(null) }]),
    '-',
    ...solo,
  ]);
  const who = (
    <>
      <Avatar name={user.name} />
      <span className="col gap0 persona-t">
        <span className="t-strong ellipsis">{user.name}</span>
        <span className="t-cap muted">{roleName(def, user.role)}</span>
      </span>
    </>
  );
  return (
    <div
      className={cx('app', 'acc-' + th.accent, 'nav-' + navKind, th.density === 'compact' && 'dense', compact && 'compact')}
      ref={box[0]}
    >
      <header className="app-head">
        <span className="app-logo">
          <Icon n={def.theme.icon} />
        </span>
        <strong className="app-name ellipsis">{compact && inSet ? 'Settings' : compact && scr ? scr.name : app.name}</strong>
        <span className="grow" />
        {admin && !compact && (
          <Tip text="Settings">
            <button
              className={cx('app-gear', inSet && 'on')}
              aria-label="Settings"
              aria-current={inSet ? 'page' : undefined}
              onClick={settings}
            >
              <Icon n="settings" s="20" />
            </button>
          </Tip>
        )}
        {compact ? (
          <button
            className="persona"
            aria-haspopup="dialog"
            aria-label={'Account ' + initials(user.name) + ', signed in as ' + user.name}
            onClick={() => patchPane(pane, { sheet: 'me' })}
          >
            <Avatar name={user.name} size="sm" />
          </button>
        ) : items.length ? (
          <Menu
            align="right"
            title={only ? 'Your menu' : 'Switch user or sign out'}
            btn={{
              cls: 'persona',
              body: (
                <>
                  {who}
                  <Icon n="chevDown" s="16" />
                </>
              ),
            }}
            items={items}
          />
        ) : (
          <span className="persona">{who}</span>
        )}
      </header>
      {!compact && navKind === 'top' && nav('top')}
      {!pane.test && <DemoBar app={app} />}
      <div className="app-body">
        {!compact && navKind !== 'top' && nav(navKind)}
        <main className="app-main">
          {!pane.test && !inSet && (
            <FirstRun app={app} user={user} pane={pane} scr={scr} compact={compact} builder={!given} alone={!!only} quiet={!!quiet} />
          )}
          {inSet ? (
            <SettingsPage app={app} user={user} pane={pane} compact={compact} />
          ) : scr ? (
            <Screen key={scr.id + ':' + user.id} app={app} user={user} pane={pane} scr={scr} />
          ) : (
            <Empty icon="lock" title="Nothing to open" text={roleName(def, user.role) + ' has no screens.'} />
          )}
        </main>
        <PanelMotion>{pane.rec && <RecordDrawer app={app} user={user} pane={pane} rec={pane.rec} compact={compact} />}</PanelMotion>
      </div>
      {compact && <AppTabs screens={screens} scr={scr} pane={pane} go={go} />}
      <LayerMotion>{pane.form && <RecordForm app={app} user={user} pane={pane} f={pane.form} />}</LayerMotion>
      {compact && pane.sheet && (
        <AppSheets
          app={app}
          pane={pane}
          user={user}
          users={users}
          screens={screens}
          scr={scr}
          go={go}
          swap={swap}
          solo={solo}
          guide={guide}
          noSignIn={!!only}
        />
      )}
      {!pane.test && <FirstTour app={app} user={user} pane={pane} />}
    </div>
  );
}
/** Whether a pane's username and password form is unfolded. */
function setLoginOpen(pane: Pane, open: boolean) {
  patchPane(pane, { login: { ...loginOf(pane), open } });
}
/** "Choose who you are": every person of the app with what their kind of person does. Picking one signs in. */
export function AppLogin({ app, pane, users, solo }: { app: AppRecord; pane: Pane; users: AppUser[]; solo?: SoloItems }) {
  const def = app.def,
    f = loginOf(pane),
    fid = 'lf' + app.id + pane.n;
  const login = (u: string, p: string) => {
    const r = apiCall(
      app,
      null,
      'POST',
      '/api/login',
      {
        username: u,
        password: p,
      },
      'app',
    );
    if (r.status === 200) patchPane(pane, { uid: r.data.id, screen: null, login: null });
    else patchPane(pane, { login: { ...f, open: true, err: r.error || '' } });
  };
  return (
    <div className={cx('app app-login', 'acc-' + def.theme.accent)}>
      <div className="login-card">
        <AppLogo app={app} size={64} />
        <div className="col gap0">
          <h2 className="t-sub1">{app.name}</h2>
          <p className="muted">Choose who you are</p>
        </div>
        <div className="persona-grid">
          {users.map((u) => {
            const line = roleLine(def, u.role);
            return (
              <button key={u.id} className="persona-btn" onClick={() => login(u.username, 'demo')}>
                <Avatar name={u.name} />
                <span className="col gap0">
                  <span className="t-strong">{u.name}</span>
                  <span className="t-cap">
                    {roleName(def, u.role)}
                    {u.example ? ' · Demo person' : ''}
                  </span>
                  {line && <span className="t-cap muted">{line}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <button className="login-more" aria-expanded={!!f.open} aria-controls={fid} onClick={() => setLoginOpen(pane, !f.open)}>
          <Icon n={f.open ? 'chevDown' : 'chevRight'} s="16" />
          Sign in with a username and password
        </button>
        {f.open && (
          <div className="col gap8 login-pw" id={fid}>
            <form
              className="login-form"
              onSubmit={(e) => {
                e.preventDefault();
                login(f.u, f.p);
              }}
            >
              <Input
                native
                className="input"
                id={'lu' + app.id + pane.n}
                aria-label="Username"
                placeholder="Username"
                autoComplete="off"
                value={f.u}
                onInput={(e: FormEvent<HTMLInputElement>) => patchPane(pane, { login: { ...f, u: e.currentTarget.value } })}
              />
              <Input
                native
                className="input"
                id={'lp' + app.id + pane.n}
                aria-label="Password"
                type="password"
                placeholder="Password"
                autoComplete="off"
                value={f.p}
                onInput={(e: FormEvent<HTMLInputElement>) => patchPane(pane, { login: { ...f, p: e.currentTarget.value } })}
              />
              <Btn className="btn primary" type="submit">
                Sign in
              </Btn>
            </form>
            <p className="t-cap muted">
              {'Every password is '}
              <code>demo</code>
              {'. Signing in is kept in this browser only.'}
            </p>
          </div>
        )}
        {f.err && <MBar tone="danger">{f.err}</MBar>}
        {solo && solo.length > 0 && (
          <div className="login-foot">
            <span className="t-cap muted">
              {'Built with '}
              {BRAND.name}
            </span>
            <span className="grow" />
            {solo
              .filter((it): it is Exclude<SoloItem, '-'> => it !== '-' && (it.icon === 'info' || it.icon === 'arrowLeft'))
              .map((it, i) => (
                <Btn key={i} type="button" className="btn subtle sm" onClick={it.on}>
                  {it.label}
                </Btn>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
/** What every page of a built app is given. */
export interface ScreenProps {
  app: AppRecord;
  user: AppUser;
  pane: Pane;
  scr: Screen;
}
export function Screen({ app, user, pane, scr }: ScreenProps) {
  // a page is a dashboard, a form, the agents console, or one table opened in its default view
  if (scr.type === 'dashboard') return <Dash app={app} user={user} pane={pane} scr={scr} />;
  if (scr.type === 'form') return <FormScreen app={app} user={user} pane={pane} scr={scr} />;
  if (scr.type === 'agents') return <TeamConsole app={app} user={user} pane={pane} scr={scr} />;
  return <Explorer app={app} user={user} pane={pane} scr={scr} />;
}
export function formCols(app: AppRecord, user: AppUser, t: AppTable, isNew: boolean) {
  const def = app.def,
    acc = accOf(def, user.role, t.name);
  // a calculated field is worked out by the app, so no form asks for it
  return t.columns.filter((c) => !c.formula && !isStatusCol(def, t, c) && !(isNew && t.owner === c.name && acc.list === 'own'));
}
export function FieldInput({ app, user, c, f, idp }: { app: AppRecord; user: AppUser; c: ColumnDef; f: PaneForm; idp: string }) {
  const def = app.def,
    id = idp + c.name,
    v = f.vals[c.name],
    set = (x: unknown) => setField(f, c.name, x);
  let ctl;
  if (c.type === 'longtext')
    ctl = (
      <Textarea
        native
        className="textarea"
        id={id}
        rows={3}
        value={v || ''}
        onInput={(e: FormEvent<HTMLTextAreaElement>) => set(e.currentTarget.value)}
      />
    );
  else if (c.type === 'bool') ctl = <Switch id={id} on={!!v} onChange={(x) => set(x ? 1 : 0)} text={v ? 'Yes' : 'No'} />;
  else if (c.type === 'select')
    ctl = (
      <Select native className="select" id={id} value={v || ''} onChange={(e) => set(e.target.value || null)}>
        <option value="">{c.required ? 'Choose…' : 'None'}</option>
        {(c.options || []).map((o) => (
          <option key={o} value={o}>
            {optLabel(c, o)}
          </option>
        ))}
      </Select>
    );
  else if (c.type === 'user')
    ctl = (
      <Select
        native
        className="select"
        id={id}
        value={v == null ? '' : String(v)}
        onChange={(e) => set(e.target.value ? +e.target.value : null)}
      >
        <option value="">{c.required ? 'Choose…' : 'Nobody'}</option>
        {appUsers(app)
          .filter((u) => !c.role || u.role === c.role)
          .map((u) => (
            <option key={u.id} value={String(u.id)}>
              {u.name}
              {c.role ? '' : ' · ' + roleName(def, u.role)}
            </option>
          ))}
      </Select>
    );
  else if (c.type === 'ref') {
    const rt = tableOf(def, c.ref),
      res = fetchApi(app, user, '/api/' + c.ref);
    ctl =
      res.status === 200 ? (
        <Select
          native
          className="select"
          id={id}
          value={v == null ? '' : String(v)}
          onChange={(e) => set(e.target.value ? +e.target.value : null)}
        >
          <option value="">{c.required ? 'Choose…' : 'None'}</option>
          {(res.data as StoredRow[]).map((r) => (
            <option key={r.id} value={String(r.id)}>
              {rt ? rowTitle(app, user, rt, r) : '#' + r.id}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          native
          className="input"
          id={id}
          type="number"
          min="1"
          placeholder={(rt ? rt.one : 'Record') + ' number'}
          value={v == null ? '' : v}
          onInput={(e: FormEvent<HTMLInputElement>) => set(e.currentTarget.value || null)}
        />
      );
  } else
    ctl = (
      <Input
        native
        className="input"
        id={id}
        type={
          c.type === 'date'
            ? 'date'
            : c.type === 'datetime'
              ? 'datetime-local'
              : c.type === 'number' || c.type === 'money'
                ? 'number'
                : 'text'
        }
        step={c.type === 'money' ? '0.01' : c.type === 'number' ? 'any' : undefined}
        value={v == null ? '' : v}
        onInput={(e: FormEvent<HTMLInputElement>) => set(e.currentTarget.value === '' ? null : e.currentTarget.value)}
      />
    );
  return (
    <Field id={id} label={c.label + (c.required ? ' *' : '')} error={f.errs && f.errs[c.name]} cls={c.type === 'longtext' ? 'wide' : ''}>
      {ctl}
    </Field>
  );
}
export function saveForm(app: AppRecord, user: AppUser, t: AppTable, f: PaneForm, cols: ColumnDef[]): StoredRow | null {
  const body: Dict<unknown> = {};
  cols.forEach((c) => {
    const v = f.vals[c.name];
    body[c.name] = v === undefined ? null : v;
  });
  const r = f.id
    ? apiCall(app, user, 'PATCH', '/api/' + t.name + '/' + f.id, body, 'app')
    : apiCall(app, user, 'POST', '/api/' + t.name, body, 'app');
  if (r.status === 200 || r.status === 201) {
    f.errs = {};
    f.err = '';
    return r.data;
  }
  f.errs = r.fields || {};
  // a rule of the app refused the save: its own sentence is the whole message
  f.err = (r.status === 400 || r.status === 409) && !r.fields ? String(r.error) : r.status + ' ' + r.error;
  return null;
}
/* ---------- a long form, step by step ---------- */

/** Where a person is in a form that is filled in step by step. */
interface FormWalk {
  steps: FormStep[];
  at: number;
  last: boolean;
}
/** The steps of a form and the one the person is on. Null when the form is short enough for one page. */
function stepsFor(t: AppTable, f: PaneForm, cols: ColumnDef[]): FormWalk | null {
  const steps = formSteps(t, cols, !f.id);
  if (!steps) return null;
  const at = Math.max(0, Math.min(f.step || 0, steps.length - 1));
  return { steps, at, last: at === steps.length - 1 };
}
/** Moves on to the next step, unless something this step needs is still empty. */
function nextStep(f: PaneForm, wz: FormWalk) {
  const missing = missingIn(wz.steps[wz.at], f.vals);
  if (missing.length) patchForm(f, { errs: Object.fromEntries(missing.map((c) => [c.name, 'Required'])) });
  else patchForm(f, { step: wz.at + 1, errs: {}, err: '' });
}
/** After a save was refused, opens the step that holds the first field with a problem. */
function backToError(f: PaneForm, wz: FormWalk | null) {
  const bad = wz ? stepWithError(wz.steps, f.errs) : -1;
  if (bad >= 0) f.step = bad;
}
/** The step bar, the fields of the step the person is on, and on the last step everything they entered. */
function StepsBody({ app, user, t, f, wz, idp }: { app: AppRecord; user: AppUser; t: AppTable; f: PaneForm; wz: FormWalk; idp: string }) {
  const step = wz.steps[wz.at];
  const shown = (c: ColumnDef) => {
    const v = f.vals[c.name];
    return v == null || v === '' ? '' : cellText(app, user, t, c, c.type === 'ref' || c.type === 'user' ? Number(v) : v, 0);
  };
  return (
    <div className="wz" data-wizard={step.id} data-step-n={wz.at + 1}>
      <ol className="wz-steps lg-path" aria-label={'Step ' + (wz.at + 1) + ' of ' + wz.steps.length + ': ' + step.title}>
        {wz.steps.map((s, i) => (
          <li
            key={s.id}
            className={cx('lg-step', i < wz.at && 'done', i === wz.at && 'on')}
            aria-current={i === wz.at ? 'step' : undefined}
          >
            <span className="lg-dot">{i < wz.at ? <Icon n="check" s="12" /> : i + 1}</span>
            {i < wz.at ? (
              <button type="button" className="wz-go lg-step-l" onClick={() => patchForm(f, { step: i })}>
                {s.title}
              </button>
            ) : (
              <span className="lg-step-l">{s.title}</span>
            )}
          </li>
        ))}
      </ol>
      <div className="col gap0">
        <h3 className="t-sub2">{step.title}</h3>
        <span className="t-cap muted">{step.hint}</span>
      </div>
      {step.id === 'review' ? (
        <div className="wz-review">
          {wz.steps
            .filter((s) => s.id !== 'review')
            .map((s, i) => (
              <section key={s.id} className="wz-part">
                <div className="row between gap8">
                  <h4 className="t-strong">{s.title}</h4>
                  <Btn type="button" className="btn subtle sm" data-change={s.id} onClick={() => patchForm(f, { step: i })}>
                    Change
                  </Btn>
                </div>
                <dl className="wz-facts">
                  {s.cols.map((c) => (
                    <div key={c.name} className={cx('wz-fact', c.type === 'longtext' && 'wide')}>
                      <dt className="t-cap muted">{c.label}</dt>
                      <dd>{shown(c) || <span className="muted">Not filled in</span>}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
        </div>
      ) : (
        <div className="form-grid">
          {step.cols.map((c) => (
            <FieldInput key={c.name} app={app} user={user} c={c} f={f} idp={idp} />
          ))}
        </div>
      )}
    </div>
  );
}
export function RecordForm({
  app,
  user,
  pane,
  f,
  ref,
}: {
  app: AppRecord;
  user: AppUser;
  pane: Pane;
  f: PaneForm;
  /** Set by LayerMotion, which fades the form's layer in and out. */
  ref?: Ref<HTMLDivElement>;
}) {
  const t = tableOf(app.def, f.table);
  if (!t) return null;
  const cols = formCols(app, user, t, !f.id),
    close = () => patchPane(pane, { form: null }),
    // a new record with many fields is filled in step by step; changing one keeps everything on one page
    wz = stepsFor(t, f, f.id ? [] : cols);
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (wz && !wz.last) return nextStep(f, wz);
    const row = saveForm(app, user, t, f, cols);
    if (row) {
      toast(t.one + (f.id ? ' saved' : ' created'), 'success');
      patchPane(pane, { form: null, rec: { table: t.name, id: row.id } });
    } else {
      backToError(f, wz);
      notify();
    }
  };
  return (
    <div
      className="app-modal"
      ref={ref}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <form
        className="app-dialog"
        onSubmit={save}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
        }}
      >
        <div className="dhead">
          <h2 className="t-sub1 grow">{f.id ? 'Edit ' + t.one.toLowerCase() : 'New ' + t.one.toLowerCase()}</h2>
        </div>
        <div className="dbody">
          {wz ? (
            <StepsBody app={app} user={user} t={t} f={f} wz={wz} idp={'f' + pane.n + '_'} />
          ) : (
            <div className="form-grid">
              {cols.map((c) => (
                <FieldInput key={c.name} app={app} user={user} c={c} f={f} idp={'f' + pane.n + '_'} />
              ))}
            </div>
          )}
          {f.err && <MBar tone="danger">{f.err}</MBar>}
        </div>
        <div className="dfoot">
          {/* a form in steps keeps Back before Next, as every other step by step flow here does */}
          {wz && wz.at > 0 && (
            <Btn type="button" className="btn" data-step="back" onClick={() => patchForm(f, { step: wz.at - 1 })}>
              Back
            </Btn>
          )}
          <Btn type="submit" className="btn primary" data-step={wz ? (wz.last ? 'save' : 'next') : undefined}>
            {wz && !wz.last ? 'Next' : f.id ? 'Save' : 'Create'}
          </Btn>
          <Btn type="button" className="btn" onClick={close}>
            Cancel
          </Btn>
        </div>
      </form>
    </div>
  );
}
export function FormScreen({ app, user, pane, scr }: ScreenProps) {
  const t = tableOf(app.def, scr.table);
  if (!t) return <Empty icon="warning" title="This page has no table" />;
  const f = draftOf(pane, scr.id, t.name),
    cols = formCols(app, user, t, true),
    wz = stepsFor(t, f, cols);
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (wz && !wz.last) return nextStep(f, wz);
    const row = saveForm(app, user, t, f, cols);
    if (row) {
      toast(t.one + ' created', 'success');
      patchForm(f, { done: row.id, vals: {}, step: 0 });
    } else {
      backToError(f, wz);
      notify();
    }
  };
  return (
    <div className="scr">
      <div className="scr-head">
        <div className="col gap0 grow">
          <h2 className="t-sub1">{scr.name}</h2>
          <span className="t-cap muted">
            {'Creates one '}
            {t.one.toLowerCase()}. Fields marked * are required.
          </span>
        </div>
      </div>
      <form className="form-page" onSubmit={save}>
        {f.done && (
          <MBar
            tone="success"
            action={
              <Btn
                type="button"
                className="btn sm"
                onClick={() => {
                  if (f.done != null) openRecord(pane, t.name, f.done);
                }}
              >
                Open it
              </Btn>
            }
          >
            {t.one}
            {' #'}
            {f.done}
            {' was created.'}
          </MBar>
        )}
        {wz ? (
          <StepsBody app={app} user={user} t={t} f={f} wz={wz} idp={'p' + pane.n + scr.id + '_'} />
        ) : (
          <div className="form-grid">
            {cols.map((c) => (
              <FieldInput key={c.name} app={app} user={user} c={c} f={f} idp={'p' + pane.n + scr.id + '_'} />
            ))}
          </div>
        )}
        {f.err && <MBar tone="danger">{f.err}</MBar>}
        <div className="row gap8">
          {wz && wz.at > 0 && (
            <Btn type="button" className="btn" data-step="back" onClick={() => patchForm(f, { step: wz.at - 1 })}>
              Back
            </Btn>
          )}
          <Btn className="btn primary" type="submit" data-step={wz ? (wz.last ? 'save' : 'next') : undefined}>
            {wz && !wz.last ? 'Next' : 'Create ' + t.one.toLowerCase()}
          </Btn>
        </div>
      </form>
    </div>
  );
}
export function RecordDrawer({
  app,
  user,
  pane,
  rec,
  compact,
  ref,
}: {
  app: AppRecord;
  user: AppUser;
  pane: Pane;
  rec: RecordRef;
  compact: boolean;
  /** Set by PanelMotion, which slides the panel in and out. */
  ref?: Ref<HTMLElement>;
}) {
  const def = app.def,
    t = tableOf(def, rec.table),
    close = () => patchPane(pane, { rec: null, conn: null });
  if (!t) return null;
  const res = fetchApi(app, user, '/api/' + t.name + '/' + rec.id);
  const back = compact ? (
      <Btn className="btn subtle icon" aria-label="Back" onClick={close}>
        <Icon n="arrowLeft" />
      </Btn>
    ) : null,
    shut = compact ? null : (
      <Btn className="btn subtle icon" aria-label="Close" onClick={close}>
        <Icon n="dismiss" />
      </Btn>
    );
  if (res.status !== 200)
    return (
      <InlineDrawer as="aside" className="drawer" open position="end" surfaceMotion={null} ref={ref as Ref<HTMLDivElement>}>
        <DrawerHeader className="drawer-head">
          {back}
          <strong className="grow">{t.one}</strong>
          {shut}
        </DrawerHeader>
        <DrawerBody className="drawer-body">
          <MBar tone="warning">
            {res.status === 404
              ? user.name + ' cannot open this ' + t.one.toLowerCase() + ', or it no longer exists.'
              : res.status + ' ' + res.error}
          </MBar>
        </DrawerBody>
      </InlineDrawer>
    );
  const row: StoredRow = res.data,
    acc = accOf(def, user.role, t.name),
    P = def.process && def.process.table === t.name ? def.process : null,
    sc = P ? colOf(t, P.column) : null;
  const trs = movesFor(app, user, t, row),
    locked = isLocked(P, row),
    tiles = keyNumbers(app, t);
  const del = async () => {
    if (
      !(await confirmBox({
        title: 'Delete this ' + t.one.toLowerCase() + '?',
        body: 'It is removed from the database for good.',
        yes: 'Delete',
        danger: true,
      }))
    )
      return;
    const r = apiCall(app, user, 'DELETE', '/api/' + t.name + '/' + row.id, {}, 'app');
    if (r.status === 200) {
      toast(t.one + ' deleted', 'success');
      patchPane(pane, { rec: null });
    } else {
      toast(r.status + ' ' + r.error, 'danger');
      notify();
    }
  };
  const canEdit = !locked && (acc.update === 'all' || (acc.update === 'own' && row[t.owner || 'created_by'] === user.id)),
    canDelete = acc.delete && !locked;
  const edit = () => editForm(pane, t, row);
  const kids = def.tables.filter(
    (k) =>
      k.name !== t.name && k.columns.some((c) => c.type === 'ref' && c.ref === t.name) && accOf(def, user.role, k.name).list !== 'none',
  );
  const log = fetchApi(app, user, '/api/' + t.name + '/' + row.id + '/activity'),
    out = pane.conn && pane.conn.row === row.id ? pane.conn : null;
  const runAction = (a: AppAction) => {
    const c = allConnectors().find((x) => x.id === a.connector) || {
      name: a.connector,
    };
    if (!connOn(a.connector)) return toast(c.name + ' is switched off under Connections.', 'warning');
    if (!needNet(a.label)) return;
    patchPane(pane, {
      conn: {
        row: row.id,
        name: c.name,
        label: a.label,
        res: callConnector(app, 'ui', null, a.connector, a.tool, {
          query: String(row[a.arg] || ''),
        }),
      },
    });
  };
  return (
    <InlineDrawer
      as="aside"
      className="drawer"
      open
      position="end"
      surfaceMotion={null}
      aria-label={t.one + ' details'}
      ref={ref as Ref<HTMLDivElement>}
    >
      <DrawerHeader className="drawer-head">
        {back}
        <div className="col gap0 grow">
          <span className="t-cap muted">
            {t.one}
            {' #'}
            {row.id}
          </span>
          <strong className="t-sub2">{rowTitle(app, user, t, row)}</strong>
        </div>
        {shut}
      </DrawerHeader>
      <DrawerBody className="drawer-body">
        <DemoNote app={app} table={t.name} row={row} />
        {P && <StagePath app={app} t={t} row={row} />}
        {P && (
          <div className="row wrap">
            <span className={'badge b-' + stateTone(def, t, sc, row[P.column])}>{stateLabel(def, t, sc, row[P.column])}</span>
            <Moves app={app} user={user} t={t} row={row} />
            {!trs.length && (
              <span className="t-cap muted">
                {'No workflow action for a '}
                {roleName(def, user.role).toLowerCase()}
                {' at this status'}
              </span>
            )}
          </div>
        )}
        <KeyNumbers app={app} user={user} t={t} row={row} />
        <dl className="fields">
          {t.columns
            .filter((c) => !isStatusCol(def, t, c) && !tiles.includes(c))
            .map((c) => (
              <div key={c.name} className={cx('f', c.type === 'longtext' && 'wide')}>
                <dt>
                  {c.label}
                  <CalcMark app={app} t={t} c={c} />
                </dt>
                <dd>
                  <Cell app={app} user={user} t={t} c={c} v={row[c.name]} />
                </dd>
              </div>
            ))}
        </dl>
        {locked && P && (
          <p className="lg-locked t-cap muted">
            <Icon n="lock" s="16" />
            {'Locked: ' + stateLabel(def, t, sc, row[P.column]).toLowerCase() + ' ' + t.label.toLowerCase() + ' can no longer be changed.'}
          </p>
        )}
        {(canEdit || canDelete || def.actions.some((a) => a.table === t.name)) && (
          <div className="row wrap">
            {canEdit && (
              <Btn className="btn sm" onClick={edit}>
                <Icon n="edit" s="16" />
                Edit
              </Btn>
            )}
            {canDelete && (
              <Btn className="btn sm" onClick={del}>
                <Icon n="trash" s="16" />
                Delete
              </Btn>
            )}
            {def.actions
              .filter((a) => a.table === t.name)
              .map((a) => (
                <Btn
                  key={a.id}
                  className="btn sm"
                  disabled={!online()}
                  title={online() ? 'Calls the ' + a.connector + ' connection' : 'Needs internet'}
                  onClick={() => runAction(a)}
                >
                  <Icon n="plug" s="16" />
                  {a.label}
                </Btn>
              ))}
          </div>
        )}
        {out && (
          <section className="conn-out">
            <div className="row between">
              <h3 className="sec-h">
                {out.label}
                {' · '}
                {out.name}
              </h3>
              <Proto>Sample response</Proto>
            </div>
            {out.res.ok ? (
              <ul className="rel">
                {arr<{ url?: string; title?: string; excerpt?: string }>((out.res.result as { results?: unknown }).results).map((x, i) => (
                  <li key={i}>
                    <a className="rel-i" href={x.url} target="_blank" rel="noopener noreferrer">
                      <span className="col gap0 grow">
                        <span className="t-strong">{x.title}</span>
                        <span className="t-cap muted">{x.excerpt}</span>
                      </span>
                      <Icon n="open" s="16" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <MBar tone="warning">{String((out.res.result as { error?: unknown }).error)}</MBar>
            )}
          </section>
        )}
        {kids.map((k) => (
          <LineItems key={k.name} app={app} user={user} pane={pane} t={t} k={k} row={row} />
        ))}
        <section>
          <h3 className="sec-h">Activity</h3>
          {log.status === 200 && log.data.length ? (
            <ul className="act">
              {(log.data as { id: number; who?: string; action: string; detail?: string; at: string }[]).map((a) => (
                <li key={a.id}>
                  <span className="t-strong">{a.who || 'Someone'}</span> {a.action}
                  {a.detail ? ' · ' + a.detail : ''}
                  <span className="muted t-cap">
                    {' · '}
                    {fmtOf(app.def).dateTime(a.at)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted t-cap">
              Nothing since it was created{row.created_at ? ' on ' + fmtOf(app.def).date(String(row.created_at)) : ''}.
            </p>
          )}
        </section>
      </DrawerBody>
    </InlineDrawer>
  );
}
/* ---------- the stage: the built app, as one or two users, with the walkthrough player ---------- */
export function startWalk(app: AppRecord) {
  const st = stageOf(app);
  st.tour = {
    i: 0,
    res: [],
    state: {
      rows: {},
      last: null,
    },
  };
  st.panes[0].form = null;
  U.view[app.id] = 'app';
  notify();
}
export function StageView({ app }: { app: AppRecord }) {
  const st = stageOf(app),
    def = app.def,
    ready = def.screens.length > 0 && dbExists(app.id);
  if (!ready)
    return (
      <div className="stage" data-tour="stage">
        <Empty
          icon="layout"
          title="The app is not built yet"
          text="When the Screens station has passed its checks, the working app appears here."
        />
      </div>
    );
  const users = appUsers(app),
    p0 = st.panes[0],
    only = soleUser(app, users),
    // who the first pane shows: the person picked, or the only kind of person there is
    shown = users.find((u) => u.id === p0.uid) || only,
    saved = app.tpl ? REC[app.tpl] : undefined,
    // the person Settings opens as: whoever is on show when they may open it, else the first person who may
    boss = shown && canOpenSettings(def, shown.role) ? shown : users.find((u) => canOpenSettings(def, u.role));
  const setUser = (pane: Pane, id: number | null) => patchPane(pane, { uid: id, screen: null, rec: null, form: null, guide: null });
  const split = () => toggleSplit(st, users);
  return (
    <div className="stage" data-tour="stage">
      <div className="stage-bar">
        <label className="t-cap muted hide-sm" htmlFor={'pv' + app.id}>
          Preview as
        </label>
        <Select
          native
          className="select sm"
          id={'pv' + app.id}
          aria-label="Preview as"
          value={shown ? String(shown.id) : ''}
          onChange={(e) => setUser(p0, e.target.value ? +e.target.value : null)}
        >
          {!only && <option value="">Sign-in screen</option>}
          {users.map((u) => (
            <option key={u.id} value={String(u.id)}>
              {u.name}
              {' · '}
              {roleName(def, u.role)}
            </option>
          ))}
        </Select>
        {/* one kind of person: there is nobody else to compare with */}
        {(!only || st.split) && (
          <Btn
            className={cx('btn sm', st.split && 'on')}
            aria-pressed={st.split}
            title="Open the app twice, as two different users, to see the access rules side by side"
            onClick={split}
          >
            <Icon n="split" s="16" />
            <span className="hide-sm">Two users</span>
          </Btn>
        )}
        <Btn
          className="btn sm"
          disabled={!shown}
          title={shown ? 'Show ' + shown.name + ' the welcome again, as on their first visit' : 'Choose a person under Preview as first'}
          onClick={() => shown && replayFirstRun(app, shown, p0)}
        >
          <Icon n="handRight" s="16" />
          <span className="hide-sm">Replay first run</span>
        </Btn>
        <LookMenu app={app} />
        <Btn
          className="btn sm stage-settings"
          disabled={!boss}
          title={boss ? "Open the app's own Settings page, as " + boss.name : 'Nobody in this app can open Settings'}
          onClick={() => boss && patchPane(p0, { uid: boss.id, screen: SETTINGS_SCREEN, rec: null, form: null, guide: null })}
        >
          <Icon n="settings" s="16" />
          <span className="hide-sm">Settings</span>
        </Btn>
        <Btn
          className="btn sm"
          id="report-problem"
          title="Say what is wrong here. You get a plan before anything changes."
          onClick={() => openDialog('report', { app: app.id, here: true })}
        >
          <Icon n="flag" s="16" />
          <span className="hide-sm">Report a problem</span>
        </Btn>
        <span className="grow" />
        {saved && hasDemoData(app) && (
          <span className="hide-sm">
            <Proto>{'Demo data' + (saved.sampleNote ? '. ' + saved.sampleNote : '')}</Proto>
          </span>
        )}
        <Btn className="btn sm" data-tour="walk" disabled={!def.tour.length} onClick={() => startWalk(app)}>
          <Icon n="playOutline" s="16" />
          <span className="hide-sm">Play walkthrough</span>
        </Btn>
        <DemoActions app={app} />
      </div>
      <div className={cx('devices', st.split && 'two')}>
        <div className="device">
          <AppPane app={app} pane={p0} quiet={!!st.tour} />
        </div>
        {st.split && (
          <div className="device">
            <AppPane app={app} pane={st.panes[1]} quiet={!!st.tour} />
          </div>
        )}
      </div>
      {st.tour && <WalkPlayer app={app} st={st} T={st.tour} />}
    </div>
  );
}
/** Change how the app looks right here on the App page: accent, navigation and row density. Each pick is planned like
 *  a chat change, so only the UI agent's Screens station and the stations after it run again. */
/** royalBlue → Royal blue */
const accentName = (a: string) => label(a.replace(/([A-Z])/g, ' $1').toLowerCase());
function LookMenu({ app }: { app: AppRecord }) {
  const th = app.def.theme;
  const blocked = editBlocked(app);
  const pick = (patch: Record<string, string>) => {
    void editFromCanvas(app as AppRecord & { def: BackedDef }, { op: 'set_theme', ...patch }, 'App page').then((why) => {
      if (why) toast(why, 'warning');
    });
  };
  // the current choice keeps its tick and stays readable; picking it again changes nothing
  const keep = (now: boolean, patch: Record<string, string>) => () => {
    if (!now) pick(patch);
  };
  const items: (MenuEntry | '-')[] = [
    { label: 'Navigation', head: true },
    ...(['side', 'top', 'rail'] as const).map((n) => ({
      label: n === 'rail' ? 'Icon rail' : n === 'side' ? 'Side' : 'Top',
      check: (th.nav || 'side') === n,
      on: keep((th.nav || 'side') === n, { nav: n }),
    })),
    '-',
    { label: 'Rows', head: true },
    ...(['comfortable', 'compact'] as const).map((d) => ({
      label: label(d),
      check: (th.density || 'comfortable') === d,
      on: keep((th.density || 'comfortable') === d, { density: d }),
    })),
    '-',
    {
      // fourteen colours: a submenu keeps the menu short enough to show without scrolling
      label: (
        <>
          <span className={'swatch acc-' + th.accent} aria-hidden="true" />
          Accent colour
        </>
      ),
      hint: accentName(th.accent),
      sub: ACCENTS.map((a) => ({
        label: (
          <>
            <span className={'swatch acc-' + a} aria-hidden="true" />
            {accentName(a)}
          </>
        ),
        check: th.accent === a,
        on: keep(th.accent === a, { accent: a }),
      })),
    },
  ];
  return (
    <span title={blocked || 'Change the look. Only the Screens station and the ones after it run again.'}>
      <Menu
        align="left"
        btn={{
          cls: 'btn sm look-btn',
          label: 'Look',
          body: (
            <>
              <Icon n="color" s="16" />
              <span className="hide-sm">Look</span>
            </>
          ),
        }}
        items={blocked ? [{ label: blocked, disabled: true }] : items}
      />
    </span>
  );
}
/** Two users side by side, or one. The second pane signs in as someone with another role. */
function toggleSplit(st: Stage, users: AppUser[]) {
  st.split = !st.split;
  const p0 = st.panes[0];
  if (st.split && st.panes[1].uid == null) {
    const cur = users.find((u) => u.id === p0.uid),
      other = users.find((u) => !cur || u.role !== cur.role);
    if (!cur && users[0]) p0.uid = users[0].id;
    st.panes[1].uid = other ? other.id : null;
  }
  notify();
}
/** Plays one walkthrough step against the API and shows its outcome in the first pane. Does not redraw. */
function walkExec(app: AppRecord, st: Stage, T: Walk, i: number) {
  const x = tourExec(app, T.state, app.def.tour[i]),
    p = st.panes[0];
  T.res[i] = {
    ok: x.ok,
    detail: x.detail,
  };
  if (x.user) {
    p.uid = x.user.id;
    p.form = null;
  }
  if (x.screen) p.screen = x.screen;
  // what the walkthrough makes is made up too: it carries the Demo tag and leaves with the demo data
  if (x.ok && x.rec && app.def.tour[i].do === 'create') setDemoMark(app, x.rec.table, x.rec.id, true);
  p.rec = x.rec || null;
  p.vs = {};
}
/** The walkthrough's buttons: do this step, go to the next one, run the rest, close. */
function walkDo(app: AppRecord, st: Stage, T: Walk) {
  walkExec(app, st, T, T.i);
  notify();
}
function walkNext(T: Walk) {
  T.i++;
  notify();
}
function walkAll(app: AppRecord, st: Stage, T: Walk) {
  const n = app.def.tour.length;
  for (let i = T.i; i < n; i++) if (!T.res[i]) walkExec(app, st, T, i);
  T.i = n;
  notify();
}
function closeWalk(st: Stage) {
  st.tour = null;
  notify();
}
export function WalkPlayer({ app, st, T }: { app: AppRecord; st: Stage; T: Walk }) {
  const steps = app.def.tour,
    step = steps[T.i],
    done = T.i >= steps.length,
    r = T.res[T.i];
  const close = () => closeWalk(st);
  return (
    <div className="walk" role="dialog" aria-label="Walkthrough">
      <div className="row between">
        <strong>Walkthrough</strong>
        <Btn className="btn subtle icon sm" aria-label="Close walkthrough" onClick={close}>
          <Icon n="dismiss" s="16" />
        </Btn>
      </div>
      <div className="walk-dots" aria-hidden="true">
        {steps.map((s, i) => (
          <span key={i} className={cx('dot', i === T.i && 'cur', T.res[i] && (T.res[i].ok ? 'ok' : 'bad'))} />
        ))}
      </div>
      {done ? (
        <>
          <p>
            <strong>
              {T.res.filter((x) => x && x.ok).length}
              {' of '}
              {steps.length}
              {' steps passed.'}
            </strong>
            {
              ' These are the steps the Walkthrough station ran as the acceptance test. The records they made here are marked "Demo". Remove demo data clears them.'
            }
          </p>
          <div className="row">
            <Btn className="btn primary sm" onClick={close}>
              Done
            </Btn>
            <Btn className="btn sm" onClick={() => startWalk(app)}>
              Play again
            </Btn>
          </div>
        </>
      ) : (
        <>
          <p className="t-cap muted">
            {'Step '}
            {T.i + 1}
            {' of '}
            {steps.length}
            {' · as '}
            {roleName(app.def, step.role)}
          </p>
          <p>{step.say}</p>
          {r && (
            <div className={cx('walk-res', r.ok ? 'ok' : 'bad')}>
              <Icon n={r.ok ? 'checkCircle' : 'errorCircle'} s="16" />
              <span className="mono">{r.detail}</span>
            </div>
          )}
          <div className="row">
            {!r ? (
              <Btn className="btn primary sm" onClick={() => walkDo(app, st, T)}>
                <Icon n="play" s="16" />
                Do it
              </Btn>
            ) : (
              <Btn className="btn primary sm" onClick={() => walkNext(T)}>
                {T.i === steps.length - 1 ? 'Finish' : 'Next step'}
              </Btn>
            )}
            <Btn className="btn subtle sm" onClick={() => walkAll(app, st, T)}>
              Run all
            </Btn>
          </div>
        </>
      )}
    </div>
  );
}

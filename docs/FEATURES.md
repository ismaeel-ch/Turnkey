# Every Turnkey feature

Turnkey turns one sentence into a working business app, built by a team of agents you can watch. This page lists
everything it does, with a picture for each part. Every picture was taken from the app in **Demo** (saved builds, no
model calls), so you can follow along on the live site: **https://turnkey-bay.vercel.app** (no login).

Contents: [Getting in](#1-getting-in) · [Demo and Live](#2-demo-and-live-and-switching-between-them) ·
[Guided build](#3-guided-build-from-a-sentence-to-a-plan) · [The agent team](#4-the-agent-team-builds-it) ·
[Agents chat](#5-the-agents-chat) · [Customise the workflow](#6-customise-the-build-workflow) ·
[The built app](#7-the-built-app) · [Change on the canvas](#8-change-the-app-directly) ·
[Releases and versions](#9-releases-versions-and-going-back) · [Share, install, download](#10-share-install-and-download) ·
[Phone and tablet](#11-phone-and-tablet) · [Workspace comfort](#12-workspace-comfort) ·
[Safe to leave public](#13-safe-to-leave-public)

## 1. Getting in

- **No login and no sign-up.** The first screen offers **Try a sample** (the Sales bidding desk, one question, a plan
  and a build), **Describe your own** (an empty workspace with the sentence box), or **Get started** (a five-step
  setup: account, workspace, theme and Live). A demo account is made for you.
- **Home** has the sentence box and the saved apps, grouped: _For a software house_ (sprint board, timesheets and
  billing, client onboarding, project planner, bidding desk, helpdesk, leave), _Apps that work things out_ (order
  desk, vet practice, project planner, service dispatch), apps with their own agent team, and plain business apps.
  **Your apps** lists what you have built.
- Your apps and their data are kept in your own browser (IndexedDB and a SQLite file per app), so they are still
  there next time.

| First screen                                                                                                                                          | Home                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| ![The first screen: Say what the work is, get the whole app ready to use, with Try a sample, Describe your own and Get started](features/welcome.png) | ![Home: the sentence box, how a build goes in four steps, and the saved apps for a software house](features/home.png) |

## 2. Demo and Live, and switching between them

- The **Live** switch sits in the title bar of every screen.
  - **Off (Demo):** a sentence is matched to the closest saved build, which is replayed step by step. No model is
    called, nothing is spent, and it works offline.
  - **On (Live):** your sentence goes to a real model (Claude) on Turnkey's server. The Planner writes questions and a
    plan for your own words, and each builder agent runs for real, streamed to the browser over AG-UI.
- You can switch at any time, also between builds. Apps built in Live and apps replayed in Demo sit side by side in
  your library and work the same way afterwards.
- Live **follows your connection**. Offline, Live turns itself off and says so, and comes back when you reconnect.
  **Simulate offline** (title bar) lets you try that without pulling the cable.
- With no model key on the server, Live says plainly that no model is connected; every saved build and every screen
  still works.
- A Live session is capped at 40 model calls, and the server has daily call and dollar caps (see
  [section 13](#13-safe-to-leave-public)).

![The title bar: Agents, the Live switch with the Demo badge, Online, Install, debug mode, help and the account](features/live-switch.png)

## 3. Guided build: from a sentence to a plan

- Type one sentence, for example `A clinic books appointments for patients with its doctors`. The steps bar shows
  **Describe, Questions, Plan, Build**.
- The **Planner** says what it understood and asks up to five **question cards**: who it is for, approvals, who sees
  what, demo data. Each card marks the usual choice, can be skipped, and can be changed later with **Change**. The plan
  beside the cards fills in as you answer.
- **The plan in plain words:** who uses it, which lists it keeps and their fields, how a record moves through its
  stages, who can see and do what, what the app works out and checks, which agents will build it, and what is _not_ in
  this version. **Nothing is built until you press Build it.**

| Question cards                                                                                                     | The plan                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| ![The Planner's question card with the usual choice marked, and the plan so far beside it](features/questions.png) | ![The plan for CareDesk: who uses it, the lists, the stages, who can see and do what, and Build it](features/plan.png) |

## 4. The agent team builds it

- **Code, not a model, picks the team from the plan:** List builder, Rules builder, View advisor, Screen designer and
  Tester, plus an Access checker when people keep records to themselves and a List checker when there are many lists
  (five to eight agents). Steps a plan does not need are skipped, and the Build tab says why.
- **The Build tab** shows one line per step with its agent, from Working to Done, and what each made.
- **Checks after every step.** Code applies each answer (creates the tables, calls every endpoint as every role, draws
  every screen) and sends failed work back to the same agent with the failures, three attempts at most.
- **The Tester** writes test cases from the plan, code plays them, and a failing test goes to the Rules builder for a
  repair. An app is ready only when its tests pass.
- **Approvals.** A build with money or several kinds of people pauses for you to check the rules, and you can place
  your own approval after any step. The build waits on the canvas and in chat until you answer.
- **Show how it was built** opens the same run four ways: the **workflow canvas** (each agent a node, each check a gate
  under it), the **Timeline** (one lane per agent, with model calls, tokens and cost on top), the **Log**, and a
  **Meeting** view (a tile per agent, the one at work rings, one waiting for you raises a hand).
- **Agents panel** (left edge): every step, tool call and hand-off as it happens, a "How it works" page, and what
  the agents have spent.
- **Who made what:** every table, field, rule, view and screen remembers which agent made it or last changed it.

| The build as steps                                                                                          | Behind "Show how it was built"                                                                                            |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ![CareDesk is built: seven steps, each with its agent, all Done, 142 checks pass](features/build-steps.png) | ![The workflow canvas: one node per agent with a check gate under each](features/canvas.png)                              |
| ![The run timeline, one lane per agent, with the cost line](images/timeline.png)                            | ![The Tester's panel: run 1 fails one of 170 tests, the Rules builder repairs it, run 2 passes](images/tester-repair.png) |
| ![The Agents panel's How it works page](images/how-it-works.png)                                            | ![The build waits for the owner: an approval card in chat and a node on the canvas](images/approval.png)                  |

## 5. The agents chat

- A chat sidebar is docked beside every app. Agents post **cards** in it: options, approvals, summaries, change plans
  and the release card.
- **Type a change** ("Add a notes field to patients"). You get questions and a plan card first; nothing changes until
  you say **go ahead**, and only the steps the change touches run again. Suggested changes sit under the box as chips.
- **Release from the chat:** say "release" and a card offers the version, the kind of change, what new people start
  with and the notes. Answer yes or no in words.

![A change from chat: the change plan card with what it will run and which steps run again, then Applied](images/chat-cards.png)

## 6. Customise the build workflow

- The build is a workflow you can change. On the canvas, drag steps from a palette onto a gate, add approval gates,
  add review agents (data, security, insight, wording, UI stylist) or describe an agent of your own.
- The workflow is compiled into a LangGraph graph and that graph runs the build.
- After an edit, only the stations it touches run again, after a short wait so a burst of edits makes one run (this
  protects the model budget in Live).

## 7. The built app

- **A real, working app:** its own SQLite database in the browser, sign-in for each person, pages, forms, rules and
  tests. Each kind of person sees only what its rules allow; **Preview as** switches person, and **Two users** shows
  two side by side.
- **Fourteen view types** (table, board, calendar, timeline, charts, dashboards and more), a filter popover and
  **More views** when the tabs do not fit.
- **Apps that work things out:** calculated fields (a line total, an order total, what is left of a budget), rules
  that refuse a bad save with a plain sentence, stage moves held back until a condition holds, locked stages. Record
  pages show the stage path, worked-out numbers and linked lines with totals; the overview starts with **Waiting for
  you**.
- **Long forms come in steps**, with a last step that shows every answer before saving.
- **First use:** choose who you are, a welcome for each kind of person that lists what they can do, a short tour
  (**Show me around**), a checklist, and empty screens that say what to do first.
- **Demo data** is marked, removed in one step with **Remove demo data**, and brought back with **Undo**. It never
  takes your own records with it.
- **Settings inside every app** (the gear, for the people who run it): General (name, colour, navigation, row
  height), People (add, rename, change role, remove), Stages, Limits (the numbers in its rules), Formats (currency,
  number marks, dates, 12 or 24 hour clock, first day of the week), Pages (where each person lands) and Data (demo
  data, download or restore the database, Start over). Changes apply at once with no agent run.
- **Agent teams inside apps.** Six saved apps have their own team that works on a case: Sales bidding desk
  (Qualifier, Pricing, Red team), Grant review desk, Fact-check desk, Prior-art scout and Debate partner. In Live the
  team runs on the server and looks things up in Wikipedia, World Bank, OpenAlex, arXiv or PatentsView; a run stops
  for a person to add a point; each agent's line shows what its model calls cost.

| Welcome for each person                                                                                      | The app's own Settings                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| ![CareDesk welcomes Sara, the receptionist, with what she can do and Show me around](features/first-use.png) | ![The Settings page of CareDesk: General, People, Stages, Formats, Pages, Data, with colour, navigation and rows](features/app-settings.png) |
| ![The built CareDesk app with its pages and the demo data bar](features/app.png)                             | ![The Bid room: three agents have scored, priced and challenged a tender](images/bid-room.png)                                               |

## 8. Change the app directly

- **Data page** (under Details): add, rename or remove a field. **Look** menu on the App page: navigation (side, top,
  icon rail), row height and colour. **Rename** the app.
- Each edit appears in chat as yours and goes through the same plan card and partial re-run as a change typed in chat.
- **Details** also holds the Tests, the API (every endpoint, callable as any role) and **Connections**: public sources
  and Microsoft Learn (through its keyless MCP server), each with a live **Test** button.

| Data page                                                                                       | Connections                                                                                      |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ![The Data page: tables, columns and rows of the app's SQLite database](features/data-page.png) | ![The Connections page with public sources and a Test button for each](features/connections.png) |

## 9. Releases, versions and going back

- **Release version 1.0** runs every test first and asks what people start with: empty, demo data, or your current
  records.
- After a release, **Something wrong, or something missing?** takes a sentence and gives a plan. The change waits in a
  **draft** only you see; compare **Before and after**, press **It works**, then release it as **Fixes 1.0.1**, **New
  features 1.1** or **Big change 2.0**. One change can be released on its own while the rest of the draft waits.
- **Change something** sits beside Open the app after the first build, so the change box works before 1.0 too.
  **Release again without changes** asks only for a reason.
- People with the link keep the released version until you release the next one, and their records are carried over.
- **Versions** keeps every release with its tests and notes, and **Go back to this**. **Undo**, **Redo** and **Version
  history** cover every edit, by an agent or by you.

| The Release page                                                                                                   | A fix after 1.0                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| ![The Release page after 1.0: Release a new version, Share and install, Versions and Export](features/release.png) | ![A change waits in the draft with Before and after, It works, and the kind of release](images/fix-after-release.png) |
| ![The Versions list: 1.1 current and 1.0, each with Go back to this](images/versions.png)                          | ![Version history: every change saved with who made it, with Restore](features/history.png)                           |

## 10. Share, install and download

- **Share by link.** Pick what people start with and whether they land on the sign-in screen, then copy the link. A
  **short link** (`turnkey-bay.vercel.app/<name>`) or a **long link** that holds the whole app in itself and works
  without the server. **Preview what they see** first.
- **Opening a link** shows the app on its own, with its name, icon and sign-in, not Turnkey. Records stay in the
  visitor's own browser. **Save a copy to my library** keeps it. Links show a proper preview when pasted into chat
  apps.
- **Install as an app.** Turnkey itself (Install in the title bar) and every built app, under its own name and icon,
  on a computer or a phone. The dialog gives the exact steps for each browser. An installed app offers the update when
  a new version is released, and saved builds work offline.
- **Download the deliverable.** One document made from the app as it is now (brief, tables, rules, screens, tests,
  which agent made what, the run timeline) as **Markdown**, a printable **PDF**, a **web page**, the **SQLite
  database**, or **everything in a zip**.
- **Your data:** import a `.sqlite` file, back up and restore the whole workspace, duplicate an app with its data,
  reset an app's data, delete an app, or erase everything.

| Share dialog                                                                                                                   | What someone with the link sees                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| ![Share CareDesk: what people start with, how they open it, the link, Copy link and Preview what they see](features/share.png) | ![CareDesk opened from its link on its own: choose who you are, with an Install bar on top](features/shared-app.png)        |
| ![Install Turnkey: opens in its own window, works offline, with steps for this browser](features/install.png)                  | ![Export the deliverable: Document (.md), PDF, Page (.html), Database (.sqlite) and Everything (.zip)](features/export.png) |

## 11. Phone and tablet

- Turnkey and every built app have phone and tablet layouts: the build, the chat, the meeting, the app's lists and
  forms, release cards and settings all fit a 390 px screen, with bottom tabs and sheets. Installed on a phone, a
  built app opens from the home screen like any other app.

| Phone: first screen                                        | Phone: Home                            |
| ---------------------------------------------------------- | -------------------------------------- |
| ![The first screen on a phone](features/phone-welcome.png) | ![Home on a phone](features/phone.png) |

## 12. Workspace comfort

- **Tabs** like a browser, so several apps are open at once, and several **workspaces**.
- **Command palette** (Ctrl or Cmd+K) offers only what can be done right now. **Keyboard shortcuts** (`?` lists
  them): `g h` Home, `g b` Build, `g a` App, `g r` Release, `g d` Details, `c` chat, `t` the Agents panel, Ctrl+Z and
  Ctrl+Shift+Z for undo and redo.
- **Light and dark theme**, following your system unless you choose. Microsoft **Fluent 2** throughout
  (`@fluentui/react-components` v9), with Fluent motion that stops when your device asks for reduced motion.
- **Accessible:** checked with axe on every screen in light, dark and phone width; full keyboard use.
- **Debug mode** (bug icon): AG-UI events, tool calls, model calls with their cost, SQL, API calls, state and storage.
- **Help** and **About: what is real in Turnkey** say what Demo replays and what Live does for real. An error in one
  part shows a plain message with **Try again** instead of taking down the page.

| Command palette                                                             | Dark theme                                   |
| --------------------------------------------------------------------------- | -------------------------------------------- |
| ![The command palette with commands for the open app](features/palette.png) | ![Home in the dark theme](features/dark.png) |

## 13. Safe to leave public

- The model key lives only on the server; the browser never calls a model provider.
- Only Turnkey's own agent prompts are relayed, and calls from other sites are refused.
- Rate limits per visitor and for everyone, a daily call cap, a daily dollar cap priced from the tokens used, 40 model
  calls per Live session, daily quotas on short links, and `LIVE_MODE=off` to switch Live off.
- `/api/health` shows the app is up, which model answers, the deployed commit, and the calls and spend so far.

---

More: [For judges](../judges/README.md) · [README](../README.md) · [architecture](architecture/overview.md) · [design decisions](adr/README.md)

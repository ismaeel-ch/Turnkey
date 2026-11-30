# Turnkey as a platform: research brief

_Status: FINAL, 30 Nov 2026. Facts about Turnkey are checked against the repo (v0.5.17) and the live app
https://turnkey-bay.vercel.app. Market facts are sourced (section 12). Figures marked "estimate" are ours, for framing,
and should be said as estimates on slides and in the video._

Never name the company behind the entry. Say "a software house" or "your company".

## 1. The idea in one line

Turnkey today turns one sentence into a working, tested business app. The same engine can be three things:

1. **An engineer's accelerator** inside a software house: agents draft the data model, rules, screens and tests of a
   client solution in minutes, so engineers start from a checked, working draft instead of a blank repo.
2. **A product factory**: the company packages what it builds again and again (clinics, dispatch, billing, onboarding)
   into its own industry products, each one a template plus rules plus an agent team.
3. **A self-service app builder for internal teams**: finance, HR, sales and operations describe the app they need in
   plain words and get it the same day, inside guard rails that IT sets.

Short version for a slide: **"Describe it. Approve the plan. Use it today."**

## 2. The problem

- Every business team runs on spreadsheets, email threads and forms that someone built in an afternoon. They break,
  leak, and nobody can see who changed what.
- The proper fix (a real internal app) waits in the IT or engineering backlog for weeks or months, because each one
  costs engineers time.
- A software house rebuilds the same pieces for every client: users and roles, approvals, statuses, lists, dashboards,
  audit trail, tests. Most of a "custom" business app is the same 70 to 80 percent (our estimate, to frame the pitch).
- Low-code tools help, but someone still has to learn the tool and drag every field and rule by hand. AI app builders
  are fast, but they write code that a non-engineer cannot check and IT cannot govern.

## 3. What Turnkey already does (all checkable in the live app and repo)

| Capability                                                                                                                                                                 | Where it is today                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| One sentence in, a few plain questions, a plan in plain words, nothing built until the owner presses Build it                                                              | Guided build (Planner agent, question cards, plan screen)                                                       |
| A team of agents builds it: List builder, Rules builder, View advisor, Screen designer, Tester, plus Access checker and List checker when needed                           | LangGraph graph compiled from the owner's workflow; every step streamed over AG-UI                              |
| Code checks every agent's work and sends it back (three attempts at most); the Tester's cases must pass before the app is ready                                            | Checks create tables, call every endpoint as every role, draw every view, replay the tour                       |
| Agents write definitions, never code. A fixed runtime turns them into a SQLite database, role-guarded endpoints, views and screens                                         | ADR 5 "Definitions, not code": nothing a model writes is executed                                               |
| Apps that work things out, not just forms: formulas, roll-ups, rules that refuse a bad save, conditional stage moves, locked stages, line items, a "Waiting for you" inbox | `src/shared/logic`, four complex samples (orders with budgets, vet practice, project planner, service dispatch) |
| Roles and access: each kind of person sees and does only what the plan allows, and this is tested for every role                                                           | Access matrix, generated tests                                                                                  |
| First use for each person: welcome card, one-minute tour, checklist, removable demo data                                                                                   | First-run feature in every built app                                                                            |
| Change after release: say what is wrong, get a plan, change goes to a draft, try it, release 1.1; people keep 1.0 until then; go back to any version                       | Release page, Versions list, chat release                                                                       |
| Settings page in every app (people, stages, formats, limits used in formulas)                                                                                              | App settings                                                                                                    |
| An agent team inside the app itself that looks things up in public sources (Wikipedia, World Bank, OpenAlex, arXiv, PatentsView, Microsoft Learn)                          | Fact-check, prior-art, debate, bidding and grant desks                                                          |
| Share by link, install as an app on a phone or desktop, works offline, export the database as a `.sqlite` file                                                             | PWA, share links, export                                                                                        |
| Cheap to run: a full build costs about $0.08 to $0.11 with Sonnet for design and Haiku for the rest, about one to two minutes                                              | `docs/hackathon/budget.md` (measured)                                                                           |
| 17 sample apps, led by a software house's own: sprint board and bug triage, timesheets and client billing, client onboarding                                               | Home screen                                                                                                     |
| Fluent 2 design throughout                                                                                                                                                 | Fluent UI React v9                                                                                              |

What it is not yet: data lives in the browser (no shared server database), there is no company sign-in, and it
connects only to public sources. Those are the main gaps on the roadmap (section 9).

## 4. Play 1: an accelerator for the software house's engineers

The engineer stays in charge. Turnkey does the first draft and the boring checks.

- **Pre-sales in the room.** A consultant types the client's process during the meeting. The client sees their own
  workflow, roles and rules running in ten minutes, with demo data. The plan in plain words becomes the scope
  document; the generated test cases become acceptance criteria.
- **Spec to starter.** The approved plan (lists, fields, formulas, stages, who can do what, tests) is a machine-readable
  spec. Export it as a starter project: database migrations, an API with role checks, typed models, screens, and the
  test suite. Engineers then add what is special about this client.
- **Agent tooling for engineers.** Package the same agents for the tools engineers already use (for example as skills
  and subagents for an AI coding assistant): "add a stage with a rule", "add a role", "write the access tests for this
  table". Each runs against the same checks Turnkey uses, so a change is proven before review.
- **A shared block library.** Every client project that solves something new (e.g. multi-currency invoices, SLA timers,
  approvals by amount) adds a block to the catalog. The next project starts with it. Knowledge stops living in one
  engineer's head.
- **Quality by default.** Access rules tested for every role, a guided tour replayed as an acceptance test, versioned
  releases with notes and rollback. These are usually the first things cut when a deadline is tight.

Rough value (estimate, label as such): if a typical internal business app takes 6 to 10 engineer-weeks and Turnkey
removes the first 30 to 50 percent (data model, roles, CRUD, statuses, tests, first screens), a team of ten delivering
twenty such apps a year frees roughly 40 to 100 engineer-weeks.

## 5. Play 2: the company's own industry products

A software house sees the same problems at many clients in one industry. Turnkey makes it cheap to turn that into a
product line:

- **Industry packs** = a starting plan + rules + an agent team + demo data + connectors. A client answers the Planner's
  questions and gets their own variant in minutes, then the house tailors it.
- Examples that already exist as samples: **clinic and vet practice** (appointments, doctors, visit notes, overlaps
  refused), **field service dispatch**, **project planning**, **orders with budgets**, **bids and tenders**, **grant
  review**, **client onboarding**, **timesheets and billing**.
- Next packs worth building: school admissions and fees, property and maintenance requests, logistics and delivery
  proof, NGO case management, small manufacturing work orders and quality checks, recruitment pipeline.
- **The agent team inside the product is the difference.** A bids product comes with a Qualifier, Pricing and a Red
  team; a claims product would come with an Intake checker, a Policy matcher and a Fraud flag. Each pauses for a person
  on big decisions.
- **Business model:** a subscription per pack, or per seat, plus paid tailoring by the house's engineers. Every client
  improvement can flow back into the pack.

## 6. Play 3: a platform where internal teams build their own apps

Teams describe what they need; IT sets the limits once. Concrete apps per team (each fits Turnkey's current model of
lists, stages, roles, formulas and rules):

| Team                      | Apps they would build                                                                                                             | What the agents and rules do                                                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Finance**               | Expense claims, purchase requests, vendor onboarding, invoice approval, budget tracking, month-end close checklist                | Approval by amount (over a limit needs the finance head), budget left = budget minus spent, a claim cannot be paid before it is approved, receipts required over a threshold |
| **HR**                    | Leave requests, onboarding and offboarding checklists, recruitment pipeline, interview feedback, training records, asset handover | Leave balance worked out from days taken, overlaps refused, offer cannot go out before two interviews, an employee sees only their own records                               |
| **Sales**                 | Bid desk, deal desk discount approvals, lead inbox, partner registration                                                          | Discount over 15 percent needs a director, a Pricing agent proposes three options, a Red team challenges the bid                                                             |
| **Operations / Delivery** | Sprint board, timesheets and client billing, client onboarding, resource planning, change requests                                | Planned work cannot exceed capacity, only approved hours can be invoiced, go-live needs a 30 percent deposit and no open items                                               |
| **IT**                    | Helpdesk tickets, access requests, software licence register, incident log                                                        | Access request needs the manager and the system owner, SLA timer on tickets, licences flagged before renewal                                                                 |
| **Legal / Compliance**    | Contract register and renewals, policy sign-off, risk register, audit findings                                                    | Renewal reminders, a finding cannot close without evidence, a review agent checks a draft against the policy                                                                 |
| **Admin / Facilities**    | Room and car booking, visitor log, maintenance requests                                                                           | Bookings that overlap are refused, requests routed by building                                                                                                               |

Why internal teams would trust it:

- **The owner approves a plan before anything is built**, in plain words, not code.
- **Rules are enforced, not suggested**: a broken rule refuses the save with the reason.
- **Every change is a versioned release** with notes and tests, and can be rolled back.
- **Nothing a model writes is executed**, so a bad answer fails a check instead of doing damage.

What IT controls (to add, section 9): company sign-in, which data sources a team may connect, who may publish an app
to everyone, spending caps per team, and an audit log of every build and change.

## 7. Market and competitors

| Group                            | Examples                                                                                  | What they do well                                                                                                                                                                                                 | Where Turnkey differs                                                                                                                                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Internal-tool builders           | Retool, Appsmith, Budibase, ToolJet                                                       | Fast UIs on existing databases and APIs. Retool now generates apps from a prompt on company data ("enterprise AppGen", Oct 2025) and in June 2026 added governance for apps made with other AI coding tools       | Start from data a developer has already wired up; Turnkey starts from a sentence and makes the data model, rules, roles and tests itself, with a plan a business person approves                                 |
| Enterprise low-code              | Microsoft Power Apps, OutSystems, Mendix, Salesforce, ServiceNow App Engine, Zoho Creator | Governance, connectors, scale, trust. Power Apps "Plans" (May 2025) uses agents as requirements analyst, process analyst, data modeler and architect to turn a business problem into a plan, then apps and agents | Closest in idea. Tied to one vendor's stack and per-user licences. Turnkey adds a visible, editable agent workflow, a code-run check after every agent, tests that must pass, and versioned releases a team owns |
| No-code databases and work tools | Airtable, Notion, Smartsheet, monday.com                                                  | Easy for business users                                                                                                                                                                                           | Logic is shallow: few real rules, approvals or role-tested access                                                                                                                                                |
| AI app builders ("vibe coding")  | Lovable, Bolt.new, Replit Agent, v0, Base44                                               | Very fast, prompt to full code project                                                                                                                                                                            | They write code a business user cannot check; access rules and tests are left to luck; hard for IT to govern                                                                                                     |
| AI agent and automation builders | Microsoft Copilot Studio, n8n, Zapier                                                     | Automate steps across tools                                                                                                                                                                                       | Automate tasks; they do not give a team a database, screens, roles and rules                                                                                                                                     |

**Turnkey's position:** the speed of an AI app builder with the rules, roles, tests and releases of enterprise
low-code, and a plan a business person can read and approve before anything is built. The agent team is visible, and
nothing a model writes is executed.

**Market signals (sourced, section 12):**

- **Demand for "describe it and get it" is proven.** Lovable passed $500M annualised revenue in June 2026 with about
  one million new projects a week, and was reported tracking towards $600M by August 2026.
- **The blocker is trust, not speed.** In a June 2026 survey of about 300 CTOs, CIOs and CISOs (sponsored by Retool),
  93% were concerned about AI-coded tools in production, only 8% rated their governance strong, and only 5% were very
  confident they could see all their internal tools. (Vendor survey: say "one industry survey".)
- **Business people already build.** In a 2025 survey of 1,128 builders (Retool), 48% of non-engineers said they build
  software directly, and 51% said they now solve problems in days or weeks instead of months or quarters.
- **Low-code is the mainstream way to make business apps.** Gartner forecast (2022) a $44.5B low-code market in 2026,
  with low-code tools behind 75% of new application development by 2026 and at least 80% of their users outside
  formal IT. (Older forecast: say "Gartner forecast".)
- **The big platforms are moving the same way.** Microsoft (Power Apps Plans) and Retool (AppGen) both now start from
  plain words. That confirms the direction; Turnkey's edge is checks, tests, a readable plan and an owner-editable
  agent team, packaged for a software house rather than locked to one vendor.

## 8. Architecture of the platform (built on what exists)

Layers, bottom to top. **Bold** = exists today; plain = to build.

1. **Plan language** (shared/plan): who uses it, lists, fields, formulas, stages and moves, access, checks, team. The
   contract between people and agents.
2. **Definitions runtime** (workspace engine): turns a plan into tables, guarded endpoints, views, screens, tour.
   To add: a server runtime with a shared database (Postgres or SQLite per tenant) using the same definitions.
3. **Agent line** (LangGraph + AG-UI): Planner, builders, checkers, Tester, repairs; the owner edits the workflow.
   To add: company-specific agents (e.g. "Finance policy checker") that IT can add to every line.
4. **Checks and tests** (code, not models): schema checks, every endpoint as every role, generated tests, tour replay.
5. **Catalog of blocks**: column types, views, rooms, logic functions. To add: blocks contributed by engineers
   (multi-currency, SLA timers, e-signature, file attachments, payments).
6. **Connectors**: **public sources today**. To add: company systems (ERP, HR system, CRM, email, spreadsheets,
   SharePoint), each a typed, checked tool with read or write permission set by IT.
7. **Release and governance**: **versions, drafts, rollback, share links**. To add: company sign-in (SSO), workspaces
   per team, publish approval by IT, audit log, spending caps per team, data residency.
8. **Export**: **`.sqlite` export, share links**. To add: export a starter code project for engineers (Play 1).
9. **Model gateway with guard rails** (**prompt policy, daily spend cap, rate limits, model per role**).

## 9. Roadmap from today's prototype

| When                | Milestone                                                                                                                        | Unlocks                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Today (v0.5.17)** | Working prototype, live, 17 samples, guided build, releases, logic, agent teams                                                  | Demos, pre-sales, learning                        |
| **Next 30 days**    | Server database and company sign-in; workspaces per team; audit log                                                              | Internal teams can use apps with real shared data |
| **60 days**         | Connectors to company systems (spreadsheets, email, HR and finance systems) with IT permissions; file attachments; notifications | Finance and HR pilots                             |
| **90 days**         | Export to a starter code project; agent skills for engineers' coding tools; shared block library                                 | Play 1 in client projects                         |
| **6 months**        | First two industry packs as products; template marketplace inside the company; usage and savings dashboard                       | Play 2, first revenue                             |
| **12 months**       | Self-service for every team with IT guard rails; packs sold to clients; partner programme                                        | Platform                                          |

Pilot proposal: one finance app (expense claims) and one HR app (leave and onboarding) with ten users each for four
weeks; measure time from request to working app, and hours saved per month.

## 9b. Future extensions: everything the idea can grow into

Turnkey is built from parts that can each be extended: a plan language, a catalog of blocks, a line of agents that
follows an editable workflow, code checks, connectors and a release process. Because agents only pick from the catalog
and every result is checked, each new part plugs in without making the system less safe. Here is what each part can
become. ("Today" = already in the live app.)

### Skills (what an agent knows how to do)

- Today: each builder agent has one job (lists, rules, views, screens, tests) and a schema it must follow.
- **Skill library:** small packaged know-how an agent loads when the plan needs it: "approval by amount", "leave
  balance", "SLA timer", "multi-currency invoice", "tax on line items", "e-signature", "GDPR data request".
- **Company skills:** the house writes its own once (its naming rules, its finance policy, its UI standard) and every
  build follows them.
- **Skills for engineers' tools:** the same skills packaged for AI coding assistants, so an engineer can say "add an
  approval step to this module" in their own repo and get Turnkey's checks with it.

### Workflows (how the agents work together)

- Today: the owner edits the build workflow on a canvas, adds approval gates and review agents, and only the touched
  steps re-run.
- **Saved workflow templates:** "regulated build" (extra compliance review and two approvals), "quick prototype"
  (cheap models, no review), "client delivery" (adds documentation and handover steps).
- **Workflows inside built apps:** an app's own processes become editable flows: approvals, escalations, reminders,
  scheduled jobs ("every Monday, list overdue invoices and email the owners").
- **Cross-app workflows:** a hire in the HR app starts onboarding in the IT app and a laptop request in the assets app.
- **Event triggers:** a form submitted, a date reached, a record changed, an email received, a webhook from another
  system.

### Agents (who does the work)

- Today: Planner, List builder, Rules builder, View advisor, Screen designer, Tester, Access checker, List checker;
  plus agent teams inside apps (fact-check, prior-art, debate, bids, grants) that pause for a person on big decisions.
- **Custom agents from chat:** describe a new agent ("a reviewer that checks every finance app against our expense
  policy") and add it to the line or to an app.
- **New builder roles:** Security reviewer, Accessibility checker, Performance checker, Data migration agent (imports
  an existing spreadsheet and maps its columns), Documentation writer (user guide and admin guide from the plan),
  Translator (the app in Urdu, Arabic and other languages), Report writer.
- **Agents that run the app day to day:** an inbox agent that drafts replies, a reconciliation agent for finance, a
  screening agent for recruitment, a forecast agent for sales, a "what changed this week" summary for managers.
- **Agent memory:** agents learn from the house's past builds and fixes, so the second clinic app starts from what was
  learned on the first.

### Connectors and tools (what the agents and apps can reach)

- Today: public sources (Wikipedia, World Bank, OpenAlex, arXiv, PatentsView, Microsoft Learn), checked and typed.
- **Company systems:** spreadsheets, email and calendar, SharePoint and Drive, HR systems, accounting and ERP, CRM,
  ticketing, chat tools. Read or write is set by IT per team.
- **Standard protocols:** MCP so any tool that speaks it can be added without new code; webhooks and a public API so
  other systems can call a built app.
- **Payments, e-signature, SMS and WhatsApp messages, maps, document reading (invoices, CVs, receipts).**

### App capabilities (what a built app can be)

- Today: lists, formulas, rules, stages, roles, views (table, board, calendar, timeline, chart, pivot, tree, cards),
  dashboards, settings, tours, demo data, offline, install, share links, versions.
- **More blocks:** file attachments, comments and mentions, notifications, audit history per record, document and PDF
  generation (invoices, offer letters), customer portals, public forms, maps, Gantt, kanban with WIP limits.
- **Chat inside every app:** ask the app in words ("which invoices are overdue more than 30 days?"), and it answers
  from its own data under the person's access rules.
- **Voice and mobile first:** fill a form by speaking; field staff on phones with offline sync.

### Engineer tooling (play 1, deeper)

- **Export to code:** a starter project (database migrations, API with role checks, screens, tests) from any plan.
- **Round trip:** an engineer's hand-written extension is registered as a new block, so the agents can use it next time.
- **Spec and estimate:** the plan becomes a scope document, test cases become acceptance criteria, and an estimate
  agent sizes the remaining custom work for a quote.
- **Review bots on pull requests** that run the same access and rule checks on hand-written code.

### Governance and operations (what IT needs to say yes)

- Company sign-in and roles; workspaces per team; publish approval; audit log of every build, change and release.
- Spending caps per team and per app; model choice per agent (already there in code); data residency options.
- Health dashboard: which apps are used, by whom, what broke, what it saved.
- Policy as agents: a compliance agent that every build must pass, set once by IT.

### Marketplace and ecosystem (how it grows beyond one team)

- **Internal marketplace:** teams publish apps, skills, workflows and agents; others install and adapt them.
- **Industry packs for sale** to clients (play 2), each pack = plan + skills + agents + workflows + demo data.
- **Partners** add connectors and packs; the house earns on subscriptions plus tailoring.

### The long-term picture

One sentence becomes an app; many apps become a connected company system; and the house's knowledge becomes skills,
agents and packs that make every next build faster. **The more it is used, the more it knows.**

## 10. Risks and honest limits

- Data in the browser today; real use needs the server store first.
- Apps are limited to what the catalog can express (on purpose: safety). Unusual needs still need engineers.
- Model cost and quality vary; the checks and three-attempt cap contain this, and Demo works with no model.
- Governance must come before broad roll-out, or it becomes shadow IT with a nicer face.

## 11. Key numbers to put on screen

- About $0.08 to $0.11 and one to two minutes for a full agent build (measured, Turnkey budget doc).
- A Planner plus up to seven builder and checker agents, a code check after every one, at most 3 attempts, tests must pass before an app is ready.
- 17 sample apps live today, including finance (expense manager, purchase requests, billing) and HR (leave requests).
- Lovable: $500M+ annualised revenue in June 2026 (demand). 93% of tech leaders concerned about AI-coded apps (trust gap).

## 11b. Suggested story for slides and video (2 to 3 minutes)

1. Every team runs on spreadsheets; the backlog for real apps is months long. AI builders are fast but leaders do
   not trust them in production (93% concerned, 8% say their governance is strong, one 2026 industry survey).
2. Turnkey: describe it, answer a few questions, approve the plan, the agent team builds and tests it.
3. Show it: a finance manager types "expense claims with approval over 500" and gets a working app. (The **Expense
   manager** and **Purchase requests** samples exist in Demo.)
4. Three ways to use the same engine: engineers' accelerator, industry products, internal self-service.
5. Use cases per team (finance, HR, sales, delivery, IT).
6. Why trust it: plan first, rules enforced, tested, versioned, nothing generated is executed.
7. Versus Retool / Power Apps / Lovable: speed of AI, control of enterprise low-code.
8. What it grows into: skills, workflows, custom agents, connectors, a marketplace (section 9b).
9. Roadmap and pilot ask.

## 12. Sources

Turnkey: live app https://turnkey-bay.vercel.app; repo https://github.com/ismaeel-ch/Turnkey (README.md,
docs/adr/0005-definitions-not-code.md, docs/hackathon/use-cases.md, docs/hackathon/budget.md, docs/architecture/).

Market:

- Lovable $500M annualised, 1M projects a week (TechCrunch, 9 Jun 2026): https://techcrunch.com/2026/06/09/lovable-says-it-has-hit-500m-in-annualized-revenue-with-1-million-new-projects-a-week/
- Lovable towards $600M ARR, Aug 2026 (AI Magazine): https://aimagazine.com/news/lovable-europes-vibe-coding-platform-crosses-us-600m-arr
- Retool enterprise AppGen (Retool, Oct 2025): https://retool.com/blog/introducing-enterprise-appgen
- Retool governance for AI-coded apps and C-suite survey (Business Wire, 17 Jun 2026): https://www.businesswire.com/news/home/20260617017651/en/As-Vibe-Coding-Tops-C-suites-List-of-Concerns-Retool-Unveils-First-Platform-to-Extend-Enterprise-Governance-to-All-AI-Coded-Apps
- Retool builder survey, 48% of non-engineers build (Business Wire, 7 Oct 2025): https://www.businesswire.com/news/home/20251007982081/en/Survey-Finds-48-of-Non-Engineers-Are-Already-Shipping-Production-Software-AI-Will-Enable-Even-More
- Power Apps Plans with requirements, process, data and architect agents (The New Stack, 19 May 2025): https://thenewstack.io/power-apps-plans-feature-vibe-ifies-business-app-dev/
- Gartner low-code forecast, $44.5B by 2026, 75% of new apps (InfoWorld, Dec 2022): https://www.infoworld.com/article/2337677/low-code-development-technologies-market-forecast-to-hit-445-billion-by-2026.html

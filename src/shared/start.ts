/* The start page (/start): one screen for someone who was handed a link and has never seen Turnkey. They pick their
   team, say what they need in a sentence (or tap an idea), and go straight to the questions and the plan, with no
   account form and no tour. The teams, their ideas and the saved build that stands in for each team when no model
   can be reached are here; the screen is src/workspace/start-ui.tsx. */

export const START_PATH = '/start';

export interface StartIdea {
  /** the words on the chip */
  label: string;
  /** the sentence the chip puts in the box */
  sentence: string;
}
export interface StartTeam {
  id: string;
  name: string;
  icon: string;
  accent: string;
  /** how the team is named inside a sentence: "our HR team" */
  inWords: string;
  ideas: StartIdea[];
  /** the saved build (a key of CARDS in src/workspace/catalog.ts) built when no model can be reached and no saved build matches the sentence */
  fallback: string | null;
}

export const START_TEAMS: StartTeam[] = [
  {
    id: 'hr',
    name: 'HR',
    icon: 'people',
    accent: 'purple',
    inWords: 'our HR team',
    fallback: 'leave',
    ideas: [
      {
        label: 'Leave requests',
        sentence: 'Employees ask for leave, their manager approves or rejects it, and HR keeps each person’s balance.',
      },
      {
        label: 'Job applicants',
        sentence: 'HR tracks job applicants from application to interview to offer, and interviewers leave feedback on each one.',
      },
      {
        label: 'New starters',
        sentence: 'HR gives each new employee a checklist of tasks for IT, their manager and HR, and sees who is ready for day one.',
      },
    ],
  },
  {
    id: 'finance',
    name: 'Finance',
    icon: 'money',
    accent: 'teal',
    inWords: 'our finance team',
    fallback: 'expenses',
    ideas: [
      {
        label: 'Expense claims',
        sentence: 'Staff submit expense claims with an amount and a category, their manager approves them, and finance marks them paid.',
      },
      {
        label: 'Unpaid invoices',
        sentence: 'Finance records the invoices sent to clients, sees which are overdue and notes each reminder that was sent.',
      },
      {
        label: 'Purchase requests',
        sentence: 'Staff raise purchase requests, the budget holder approves them, and finance tracks what was spent against each budget.',
      },
    ],
  },
  {
    id: 'engineering',
    name: 'Engineering',
    icon: 'code',
    accent: 'royalBlue',
    inWords: 'our engineering team',
    fallback: 'sprints',
    ideas: [
      {
        label: 'Bug tracker',
        sentence: 'Testers report bugs by severity, developers fix them, and a tester confirms each fix before the bug is closed.',
      },
      {
        label: 'Release checklist',
        sentence: 'The team plans each release as a checklist of tasks with an owner each, and the tech lead signs it off before it ships.',
      },
      {
        label: 'Test devices',
        sentence: 'Engineers borrow test phones and laptops, the lab manager checks them back in and sees which are overdue.',
      },
    ],
  },
  {
    id: 'sales',
    name: 'Sales',
    icon: 'trending',
    accent: 'pumpkin',
    inWords: 'our sales team',
    fallback: 'biddesk',
    ideas: [
      {
        label: 'Leads and deals',
        sentence:
          'Sales reps log leads and move each deal from first contact to proposal to won or lost, and the sales manager sees the pipeline.',
      },
      {
        label: 'Quotes to approve',
        sentence:
          'Reps write quotes for customers, a quote over a set amount needs the sales manager’s approval, and everyone sees what was accepted.',
      },
      {
        label: 'Client visits',
        sentence:
          'Reps plan client visits and write a short note after each one, and the manager sees which clients have not been visited lately.',
      },
    ],
  },
  {
    id: 'operations',
    name: 'Operations',
    icon: 'building',
    accent: 'pink',
    inWords: 'our operations team',
    fallback: 'helpdesk',
    ideas: [
      {
        label: 'Office repairs',
        sentence: 'Staff report things that are broken in the office, and the facilities team fixes them and marks them done.',
      },
      {
        label: 'Meeting rooms',
        sentence: 'Staff book a meeting room for a start and end time, and the office manager approves bookings longer than four hours.',
      },
      {
        label: 'IT requests',
        sentence: 'Employees raise IT requests, support agents work the queue by priority, and the team lead sees what is overdue.',
      },
    ],
  },
  {
    id: 'other',
    name: 'Something else',
    icon: 'sparkle',
    accent: 'steel',
    inWords: '',
    fallback: null,
    ideas: [
      {
        label: 'Team tasks',
        sentence: 'Our team keeps a list of tasks, each with an owner and a due date, and the team lead sees what is late.',
      },
      {
        label: 'Event sign-ups',
        sentence: 'People sign up for our events, the organiser confirms each place, and we see how many seats are left.',
      },
      { label: 'Visitor log', sentence: 'Reception logs each visitor, who they came to see and when they left.' },
    ],
  },
];

export const startTeam = (id: string): StartTeam => START_TEAMS.find((t) => t.id === id) || START_TEAMS[START_TEAMS.length - 1];

/**
 * The sentence the Planner reads: the person's own words, plus which team it is for when they did not say. One of
 * the team's own ideas already says who uses it, so it goes as it is.
 */
export function startSentence(teamId: string, text: string): string {
  const said = String(text || '')
    .trim()
    .replace(/\s+/g, ' ');
  const team = startTeam(teamId);
  if (!said || !team.inWords || team.ideas.some((i) => i.sentence === said)) return said;
  const word = team.name.toLowerCase();
  if (new RegExp('\\b' + word + '\\b', 'i').test(said)) return said;
  return said + (/[.!?]$/.test(said) ? '' : '.') + ' It is for ' + team.inWords + '.';
}

import type { Metadata } from 'next';
import { BASE_OPEN_GRAPH } from '@/server/site';
import WorkspaceLoader from '../WorkspaceLoader';
import { BootHint, BootScreen } from '@/platform/boot-screen';

const title = 'Build your own app';
const description = 'Pick your team, say what you need in plain words, and a team of agents builds a working app. No sign-up and no code.';

export const metadata: Metadata = {
  title: title + ' · Turnkey',
  description,
  alternates: { canonical: '/start' },
  openGraph: { ...BASE_OPEN_GRAPH, url: '/start', title, description },
};

// /start: the workspace, which sees this address and opens on the start page (StartScreen in
// src/workspace/start-ui.tsx): pick a team, say what you need, build. A link handed to a room of people can carry
// an event pass as /start?pass=<code> (src/server/guard/pass.ts).
export default function StartPage() {
  return (
    <div id="root">
      <BootHint />
      <WorkspaceLoader>
        <BootScreen />
      </WorkspaceLoader>
    </div>
  );
}

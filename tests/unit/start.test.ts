/**
 * The start page's teams: each has ideas to tap and a saved build that stands in when no model can be reached, and
 * the sentence the Planner reads says which team it is for when the visitor did not.
 */
import { describe, expect, it } from 'vitest';
import glyphs from '@/platform/pwa/glyphs.json';
import { slugFromPath } from '@/platform/share-link';
import { isSlug } from '@/server/share/records';
import { START_PATH, START_TEAMS, startSentence, startTeam } from '@/shared/start';
import { CARDS, matchTemplate } from '@/workspace/catalog';

describe('the start page teams', () => {
  it('each has a name, an icon that exists, three ideas and a saved build that exists', () => {
    expect(START_TEAMS.map((t) => t.id)).toEqual(['hr', 'finance', 'engineering', 'sales', 'operations', 'other']);
    for (const t of START_TEAMS) {
      expect(t.name).toBeTruthy();
      expect(Object.keys(glyphs)).toContain(t.icon);
      expect(t.ideas).toHaveLength(3);
      for (const i of t.ideas) {
        expect(i.label.length).toBeLessThanOrEqual(20);
        expect(i.sentence.length).toBeGreaterThan(40);
        expect(i.sentence.length).toBeLessThan(200);
      }
      if (t.fallback) expect(CARDS[t.fallback]).toBeTruthy();
    }
    expect(startTeam('finance').fallback).toBe('expenses');
    expect(startTeam('nothing picked').id).toBe('other');
  });

  it('adds the team to a sentence that does not name it, and leaves the rest alone', () => {
    expect(startSentence('hr', '  track   training courses ')).toBe('track training courses. It is for our HR team.');
    expect(startSentence('finance', 'Track petty cash.')).toBe('Track petty cash. It is for our finance team.');
    expect(startSentence('hr', 'HR tracks training')).toBe('HR tracks training');
    expect(startSentence('other', 'A reading list')).toBe('A reading list');
    expect(startSentence('', 'A reading list')).toBe('A reading list');
    const idea = startTeam('sales').ideas[0].sentence;
    expect(startSentence('sales', idea)).toBe(idea);
    expect(startSentence('hr', '')).toBe('');
  });

  it('has an address that is never read as a shared app’s name', () => {
    expect(slugFromPath(START_PATH)).toBeNull();
    expect(slugFromPath(START_PATH + '/')).toBeNull();
    expect(slugFromPath('/clinic-desk')).toBe('clinic-desk');
    expect(isSlug(START_PATH.slice(1))).toBe(false);
  });
});

describe('matching a sentence to a saved build', () => {
  it('can ask for more than one shared word, so a team’s own build wins over a weak match', () => {
    const weak = 'Track petty cash handed to staff and what came back';
    expect(matchTemplate(CARDS.leave.sentence)).toBe('leave');
    expect(matchTemplate(weak, 2)).toBeNull();
    expect(matchTemplate('A software team plans sprints from a backlog and triages each bug', 2)).toBe('sprints');
  });
});

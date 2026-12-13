import { expect, it } from 'vitest';
import { fictionalFixtureIds, fixtureRows } from './fictional.mjs';
import { normalize } from './normalize.mjs';

const scope = { source: 'fictional-numbered', competition: 'premier-league', season: '2026/27', cutoff: '2026-12-02T23:59:59.999Z' };
const manifest = { scope, registryVersion: 'modern-performance.v1', pages: [{ retrievedAt: '2026-12-03T00:00:00.000Z' }] };
const source = () => fixtureRows(scope.season).flat();
const build = (rows = source(), mode) => normalize({ manifest, rows }, fictionalFixtureIds, mode);

it('reports lineup denominators, nulls, explicit zeros and paired exposure deterministically', () => {
  const rows = source();
  const actual = build(rows);
  expect(build(rows.toReversed())).toEqual(actual);
  expect(actual.report.groups).toMatchObject([
    { clubId: 'fictional-numbered:away', expected: 2, participating: 1, goalsPer90: null, passAccuracy: 50 },
    { clubId: 'fictional-numbered:home', expected: 1, participating: 1, goalsPer90: 0, passAccuracy: 75 },
  ]);
  expect(actual.report.groups[0].metrics.goals.missing).toBe(2);
  expect(actual.report.groups[1].metrics.goals.observedZero).toBe(1);
});

it('withholds unknown or late revisions from as-of views and records absent fixtures', () => {
  const rows = source();
  rows[0].revisedAt = manifest.pages[0].retrievedAt;
  expect(build(rows).report.includedFixtures).toBe(2);
  expect(build(rows, 'as-of').report.withheldFixtureIds).toEqual(fictionalFixtureIds.map(id => `fictional-numbered:${id}`));
  expect(build(rows.slice(0, 1)).report.missingFixtureIds).toEqual(['fictional-numbered:second']);
});

it('rejects conflicting duplicates, participant clubs and post-cutoff fixtures', () => {
  const rows = source();
  expect(build([...rows, rows[0]]).report.duplicateFixtures).toBe(1);
  expect(() => build([...rows, { ...rows[0], away: 'third' }])).toThrow('Conflicting fixture');
  expect(() => build([{ ...rows[0], away: 'third' }])).toThrow('participant');
  expect(() => build([{ ...rows[0], endedAt: manifest.pages[0].retrievedAt }])).toThrow('scope');
});

it('opens a new observed stint after a player changes club and keeps namespaces separate', () => {
  const rows = source();
  rows[1].lineup[0].playerId = 'one';
  rows[1].appearances[0].playerId = 'one';
  expect(build(rows).stints.map(stint => [stint.playerId, stint.clubId])).toEqual([
    ['fictional-numbered:one', 'fictional-numbered:home'],
    ['fictional-numbered:one', 'fictional-numbered:away'],
  ]);
  expect(normalize({ manifest: { ...manifest, scope: { ...scope, source: 'fictional-cursor' } }, rows }, fictionalFixtureIds).stints[0].playerId).toBe('fictional-cursor:one');
});

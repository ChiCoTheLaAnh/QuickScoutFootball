import { describe, expect, it } from 'vitest';
import { loadFictionalSnapshot, parseFictionalSnapshot, passAccuracy, per90, protocol } from './contract';
import type { Observation } from './contract';

const observed = (value: number): Observation => ({ status: 'observed', value });
const missing: Observation = { status: 'missing' };
const metrics = {
  goals: observed(0), shots: observed(0), shotsOnTarget: observed(0),
  assists: missing, keyPasses: { status: 'not_applicable' },
  passesAttempted: observed(20), passesCompleted: observed(15),
  takeOnsAttempted: missing, takeOnsCompleted: missing,
  tackles: { status: 'quarantined' }, interceptions: missing,
};

const first = {
  fixtureId: 'fictional:match-one', clubId: 'fictional:club-one', playerId: 'fictional:player-one',
  minutes: observed(90), metrics,
};
const second = {
  ...first,
  fixtureId: 'fictional:match-two',
  clubId: 'fictional:club-two',
  minutes: observed(45),
  metrics: { ...metrics, goals: missing, passesAttempted: observed(10), passesCompleted: observed(5) },
};
const example = {
  version: 1, registryVersion: protocol.registryVersion, provider: 'fictional',
  competition: protocol.competition, season: '2026/27',
  cutoff: protocol.observedCutoff, retrievedAt: '2026-12-03T10:00:00.000Z',
  fixtures: [
    { id: first.fixtureId, endedAt: '2026-08-22T16:00:00.000Z' },
    { id: second.fixtureId, endedAt: protocol.observedCutoff },
  ],
  appearances: [first, second],
};

describe('modern performance synthetic contract', () => {
  it('loads a versioned snapshot, preserves club changes and keeps absent observations distinct', async () => {
    const snapshot = await loadFictionalSnapshot({ loadSnapshot: async () => example });
    expect(snapshot.appearances.map(row => row.clubId)).toEqual([first.clubId, second.clubId]);
    expect(snapshot.appearances[0].metrics).toMatchObject(metrics);
    expect(per90(snapshot.appearances, 'goals')).toEqual({ value: 0, minutes: 90, observedFixtures: 1 });
    expect(per90(snapshot.appearances, 'assists').value).toBeNull();
    expect(passAccuracy(snapshot.appearances)).toEqual({ value: 2000 / 30, attempts: 30, observedFixtures: 2 });
  });

  it('rejects duplicates across clubs, unknown fixtures and post-cutoff finals', () => {
    expect(() => parseFictionalSnapshot({
      ...example, appearances: [first, { ...first, clubId: second.clubId }],
    })).toThrow('Duplicate player in fixture');
    expect(() => parseFictionalSnapshot({ ...example, fixtures: [example.fixtures[0]] })).toThrow('Unknown appearance fixture');
    expect(() => parseFictionalSnapshot({
      ...example, fixtures: [{ ...example.fixtures[0], endedAt: example.retrievedAt }],
    })).toThrow('Fixture ended after cutoff');
  });

  it('rejects changed scope, premature retrieval and numeric stand-ins for unavailable values', () => {
    expect(() => parseFictionalSnapshot({ ...example, provider: 'apiFootball' })).toThrow();
    expect(() => parseFictionalSnapshot({ ...example, cutoff: '2026-12-03T00:00:00.000Z' })).toThrow();
    expect(() => parseFictionalSnapshot({ ...example, retrievedAt: example.fixtures[0].endedAt })).toThrow();
    expect(() => parseFictionalSnapshot({
      ...example, appearances: [{ ...first, metrics: { ...metrics, goals: { status: 'missing', value: 0 } } }],
    })).toThrow();
  });

  it('withholds zero denominators and rejects impossible pass counts', () => {
    const [row] = parseFictionalSnapshot(example).appearances;
    expect(per90([{ ...row, minutes: observed(0) }], 'goals').value).toBeNull();
    expect(passAccuracy([{ ...row, metrics: { ...row.metrics, passesAttempted: observed(0), passesCompleted: observed(0) } }]).value).toBeNull();
    expect(() => passAccuracy([{ ...row, metrics: { ...row.metrics, passesAttempted: observed(1) } }])).toThrow();
  });
});

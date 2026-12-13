import { createHash } from 'node:crypto';
import { z } from 'zod';

const id = z.string().regex(/^[a-z0-9-]+$/);
const instant = z.iso.datetime({ precision: 3 });
const count = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('observed'), value: z.number().int().nonnegative() }),
  z.strictObject({ status: z.enum(['missing', 'not_applicable', 'quarantined']) }),
]);
const player = z.strictObject({
  playerId: id, clubId: id, role: z.enum(['defender', 'midfielder', 'forward', 'goalkeeper', 'unknown']),
});
const appearance = player.extend({
  minutes: count,
  metrics: z.strictObject({ goals: count, passesAttempted: count, passesCompleted: count }),
});
const fixture = z.strictObject({
  fixtureId: id, status: z.literal('final'), endedAt: instant,
  publishedAt: instant.nullable(), revisedAt: instant.nullable(),
  home: id, away: id,
  lineup: z.array(player).min(1), appearances: z.array(appearance),
});

const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const value = observation => observation.status === 'observed' ? observation.value : null;
const states = () => ({ observedZero: 0, observedPositive: 0, missing: 0, not_applicable: 0, quarantined: 0 });
function tally(bucket, observation) {
  const key = observation.status === 'observed'
    ? observation.value === 0 ? 'observedZero' : 'observedPositive'
    : observation.status;
  bucket[key]++;
}

function participantIndex(rows, match) {
  const map = new Map();
  for (const row of rows) {
    if (![match.home, match.away].includes(row.clubId) || map.has(row.playerId)) {
      throw new Error('Invalid or conflicting fixture participant');
    }
    map.set(row.playerId, row);
  }
  return map;
}

function addReport(group, appearance) {
  group.expected++;
  if (appearance) group.participating++;
  const minutes = appearance?.minutes ?? { status: 'missing' };
  tally(group.minutes, minutes);
  const exposure = value(minutes);
  if (exposure !== null && exposure > 0) group.exposed++;
  for (const field of Object.keys(group.metrics)) {
    tally(group.metrics[field], appearance?.metrics[field] ?? { status: 'missing' });
  }
  if (exposure === null || exposure === 0) return;
  const { goals, passesAttempted, passesCompleted } = appearance.metrics;
  if (value(goals) !== null) {
    group.goals += goals.value;
    group.goalMinutes += exposure;
  }
  if (value(passesAttempted) !== null && value(passesCompleted) !== null) {
    if (passesCompleted.value > passesAttempted.value) throw new Error('Invalid pass denominator');
    group.attempts += passesAttempted.value;
    group.completed += passesCompleted.value;
  }
}

function reportGroup() {
  return {
    expected: 0, participating: 0, exposed: 0, minutes: states(),
    metrics: { goals: states(), passesAttempted: states(), passesCompleted: states() },
    goals: 0, goalMinutes: 0, attempts: 0, completed: 0,
  };
}

export function normalize({ manifest, rows }, expectedFixtureIds, mode = 'retrospective') {
  const { scope, registryVersion } = manifest;
  if (!['retrospective', 'as-of'].includes(mode)) throw new Error('Invalid vintage mode');
  const expected = z.array(id).min(1).parse(expectedFixtureIds);
  const expectedSet = new Set(expected);
  if (expected.length !== expectedSet.size) throw new Error('Duplicate independent fixture ID');
  const seen = new Map();
  let duplicates = 0;
  const fixtures = [];
  const withheldFixtureIds = [];
  const observations = [];
  const stints = [];
  const lastClub = new Map();
  const groups = new Map();
  const namespaced = sourceId => `${scope.source}:${sourceId}`;
  const retrievedAt = manifest.pages.at(-1).retrievedAt;
  for (const raw of rows) {
    const match = fixture.parse(raw);
    if (!expectedSet.has(match.fixtureId) || match.home === match.away || match.endedAt > scope.cutoff ||
        (match.publishedAt !== null && (match.publishedAt < match.endedAt || match.publishedAt > retrievedAt)) ||
        (match.revisedAt !== null && (match.publishedAt === null || match.revisedAt < match.publishedAt || match.revisedAt > retrievedAt))) {
      throw new Error('Invalid fixture scope, status or vintage');
    }
    const serialized = JSON.stringify(match);
    const prior = seen.get(match.fixtureId);
    if (prior !== undefined) {
      if (prior !== serialized) throw new Error('Conflicting fixture duplicate');
      duplicates++;
      continue;
    }
    seen.set(match.fixtureId, serialized);
    if (mode === 'as-of' && (match.publishedAt === null || (match.revisedAt ?? match.publishedAt) > scope.cutoff)) {
      withheldFixtureIds.push(namespaced(match.fixtureId));
      continue;
    }
    fixtures.push(match);
  }
  fixtures.sort((a, b) => compare(a.endedAt, b.endedAt) || compare(a.fixtureId, b.fixtureId));
  for (const match of fixtures) {
    const lineup = participantIndex(match.lineup, match);
    const appearances = participantIndex(match.appearances, match);
    for (const row of appearances.values()) {
      const expectedPlayer = lineup.get(row.playerId);
      if (expectedPlayer?.clubId !== row.clubId || expectedPlayer.role !== row.role) {
        throw new Error('Appearance conflicts with independent lineup');
      }
    }
    for (const expectedPlayer of [...lineup.values()].sort((a, b) => compare(a.playerId, b.playerId))) {
      const actual = appearances.get(expectedPlayer.playerId);
      const clubId = namespaced(expectedPlayer.clubId);
      const playerId = namespaced(expectedPlayer.playerId);
      const key = JSON.stringify([clubId, expectedPlayer.role]);
      if (!groups.has(key)) groups.set(key, reportGroup());
      addReport(groups.get(key), actual);
      if (!actual) continue;
      observations.push({
        fixtureId: namespaced(match.fixtureId), playerId, clubId, role: actual.role,
        endedAt: match.endedAt, publishedAt: match.publishedAt, revisedAt: match.revisedAt,
        minutes: actual.minutes, metrics: actual.metrics,
      });
      if ((value(actual.minutes) ?? 0) <= 0) continue;
      let stint = lastClub.get(playerId);
      if (stint?.clubId !== clubId) {
        stint = { playerId, clubId, from: match.endedAt, through: match.endedAt };
        stints.push(stint);
        lastClub.set(playerId, stint);
      }
      stint.through = match.endedAt;
    }
  }
  const missingFixtureIds = expected.filter(fixtureId => !seen.has(fixtureId)).map(namespaced).sort(compare);
  const report = {
    expectedFixtures: expected.length,
    includedFixtures: fixtures.length,
    missingFixtureIds,
    withheldFixtureIds: withheldFixtureIds.sort(compare),
    duplicateFixtures: duplicates,
    groups: [...groups].sort(([a], [b]) => compare(a, b)).map(([key, stats]) => {
      const [clubId, role] = JSON.parse(key);
      return {
        clubId, role, ...stats,
        participationCoverage: stats.participating / stats.expected,
        exposureCoverage: stats.exposed / stats.expected,
        goalsPer90: stats.goalMinutes === 0 ? null : stats.goals * 90 / stats.goalMinutes,
        passAccuracy: stats.attempts === 0 ? null : stats.completed * 100 / stats.attempts,
      };
    }),
  };
  const snapshot = { version: 1, scope, registryVersion, mode, observations, stints, report };
  return { ...snapshot, checksum: createHash('sha256').update(JSON.stringify(snapshot)).digest('hex') };
}

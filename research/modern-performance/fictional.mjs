const observed = value => ({ status: 'observed', value });
const player = { playerId: 'one', clubId: 'home', role: 'forward' };

export const fictionalFixtureIds = ['first', 'second'];
export function fixtureRows(season) {
  const year = season === '2025/26' ? '2025' : '2026';
  const first = {
    fixtureId: 'first', status: 'final', endedAt: `${year}-08-23T16:00:00.000Z`,
    publishedAt: `${year}-08-23T17:00:00.000Z`, revisedAt: null,
    home: 'home', away: 'away', lineup: [player, { ...player, playerId: 'two', clubId: 'away' }],
    appearances: [{
      ...player, minutes: observed(90),
      metrics: { goals: observed(0), passesAttempted: observed(20), passesCompleted: observed(15) },
    }],
  };
  return [[first], [{
    ...first, fixtureId: 'second', endedAt: `${year}-09-20T16:00:00.000Z`, publishedAt: null,
    lineup: [{ ...first.lineup[1] }], appearances: [{
      ...first.appearances[0], playerId: 'two', clubId: 'away', minutes: observed(45),
      metrics: { goals: { status: 'missing' }, passesAttempted: observed(10), passesCompleted: observed(5) },
    }],
  }]];
}

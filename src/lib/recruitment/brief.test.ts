import { describe, expect, it } from 'vitest';
import { briefSchema, evaluateBrief, newBrief, restoreBrief } from './brief';
import { sortPlayers } from './playerAnalytics';
import { createPublicSimilarity } from './publicSimilarity';
import { loadStudy, releaseHash } from './wyscout';

const study = loadStudy();

describe('historical recruitment brief', () => {
  it('keeps missing required evidence unresolved and recognizes a real zero', () => {
    const rules = newBrief(releaseHash, null).criteria;
    const results = evaluateBrief(study.profiles, {
      ...rules, metrics: [{metric:'npg90', minimum:0, required:true}],
    });
    expect(results.find(({player}) => player.id === 11066)?.status).toBe('unresolved');
    expect(results.some(({player,status}) => player.values.npg90 === 0 && status === 'eligible')).toBe(true);
  });

  it('requires competition and club to match the same stint and excludes the reference', () => {
    const rules = newBrief(releaseHash, study.targetId).criteria;
    const player = study.profiles.find(({id}) => id !== study.targetId)!;
    const mixed = {...player, clubs: [
      {id:1, name:'Club A', league:'League A'},
      {id:2, name:'Club B', league:'League B'},
    ]};
    expect(evaluateBrief([mixed], {...rules, league:'League A', club:'Club B'})).toEqual([]);
    expect(evaluateBrief(study.profiles, rules).some(row => row.player.id === study.targetId)).toBe(false);
  });

  it('keeps mandatory feasibility unresolved and round-trips saved evidence', () => {
    const draft = newBrief(releaseHash, null);
    expect(evaluateBrief(study.profiles, {...draft.criteria, mandatoryFeasibility:true})
      .every(row => row.status === 'unresolved')).toBe(true);
    expect(briefSchema.parse(JSON.parse(JSON.stringify(draft)))).toEqual(draft);
    expect(briefSchema.safeParse({...draft, version:2}).success).toBe(false);
  });
});


describe('brief acceptance cases', () => {
  const draft = newBrief(releaseHash, study.targetId);
  const sterling = study.profiles.find(player => player.id === 11066)!;
  const zero = {...sterling, id: 1, values: {...sterling.values, npg90: 0}};
  const equal = {...zero, id: 2, values: {...zero.values, npg90: 0.25}};

  it('accepts equality, distinguishes zero from missing, and excludes a known hard failure', () => {
    const evaluate = (required: boolean, minimum: number) => evaluateBrief([sterling, zero, equal], {
      ...draft.criteria, metrics: [{metric:'npg90', minimum, required}],
    }).map(row => [row.status, row.checks[0].outcome]);
    expect(evaluate(true, 0.25)).toEqual([
      ['unresolved','unavailable'], ['excluded','below minimum'], ['eligible','met'],
    ]);
    expect(evaluate(false, 0.25)).toEqual([
      ['eligible','unavailable'], ['eligible','below minimum'], ['eligible','met'],
    ]);
    expect(evaluate(true, 0)[1]).toEqual(['eligible','met']);
    expect(evaluateBrief([zero], {...draft.criteria, minMinutes:zero.minutes})).toHaveLength(1);
    expect(evaluateBrief([zero], {...draft.criteria, minMinutes:zero.minutes + 1})).toHaveLength(0);
  });

  it('restores unique released comparison IDs and preserves the saved reference snapshot', () => {
    const ids = study.profiles.slice(0, 6).map(player => player.id);
    const criteria = {...draft.criteria, reference:999999};
    const saved = {id:ids[0], savedCriteria:criteria, rationale:'Shoot early', notes:'', videoQuestion:''};
    const value = {...draft, criteria, shortlist:[saved], comparison:[ids[0], ids[0], -1, '7', 999999, ...ids]};
    const restored = restoreBrief(value, releaseHash, study.profiles);
    expect(restored.comparison).toEqual(ids.slice(0, 5));
    expect(restored.criteria.reference).toBeNull();
    expect(restored.shortlist).toEqual([saved]);
    expect(() => restoreBrief({...value, evidence:'old'}, releaseHash, study.profiles)).toThrow('Saved evidence');
    expect(() => restoreBrief({...value, shortlist:[saved,saved]}, releaseHash, study.profiles)).toThrow();
  });

  it('orders tied performance observations by ID and puts missing values last', () => {
    expect(sortPlayers([sterling, {...zero,id:3}, equal, zero], {
      metric:'npg90', mode:'raw', direction:'desc',
    }).map(player => player.id)).toEqual([2,1,3,11066]);
  });

  it('preserves reference ranks and distances through brief eligibility filtering', () => {
    const model = createPublicSimilarity(study);
    const ranked = model.rank(study.targetId);
    if (ranked.status !== 'ok') throw new Error('Expected released target');
    const scoped = evaluateBrief(study.profiles, {...draft.criteria, league:'France'});
    const ids = new Set(scoped.map(row => String(row.player.id)));
    const filtered = ranked.candidates.filter(row => ids.has(row.playerId));
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.length).toBeLessThan(ranked.candidates.length);
    for (const row of filtered) {
      expect(row).toEqual(ranked.candidates[row.rank - 1]);
    }
    expect(model.rank(sterling.id).status).not.toBe('ok');
  });
});

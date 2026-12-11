import { describe, expect, it } from 'vitest';
import { briefSchema, evaluateBrief, newBrief } from './brief';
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

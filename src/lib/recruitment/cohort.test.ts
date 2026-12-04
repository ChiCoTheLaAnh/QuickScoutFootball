import { describe, expect, it } from 'vitest';
import { defaultCohortFilters, filterCohort, readCohortFilters, writeCohortFilters } from './cohort';
import { loadStudy } from './wyscout';

const study = loadStudy();

describe('released cohort filters', () => {
  it('includes the full reference by default and retains the target with complete metrics', () => {
    const all = filterCohort(study.profiles, defaultCohortFilters);
    expect(all).toHaveLength(152);
    const complete = filterCohort(all, {...defaultCohortFilters, completeOnly:true});
    expect(complete).toHaveLength(151);
    expect(complete.some(player => player.id === study.targetId)).toBe(true);
    expect(complete.some(player => player.name === 'R. Sterling')).toBe(false);
  });

  it('uses inclusive thresholds and keeps unrelated parameters when resetting', () => {
    const target = study.profiles.find(player => player.id === study.targetId)!;
    const params = new URLSearchParams('view=scatter&minWideShare=60&minMinutes='+target.minutes);
    const filters = readCohortFilters(params);
    expect(filterCohort([target], filters)).toEqual([target]);
    expect(filterCohort([target], {...filters, minWideShare:63})).toHaveLength(0);
    expect(writeCohortFilters(params,defaultCohortFilters).toString()).toBe('view=scatter');
  });

  it('folds accents and whitespace and binds club search to the eligible stint', () => {
    const sample = {
      ...study.profiles[0],
      name: 'João  Félix',
      clubs: [{ id: 1, name: 'Atlético  Madrid', league: 'Spain' }, { id: 2, name: 'Paris Saint-Germain', league: 'France' }],
    };
    expect(filterCohort([sample], defaultCohortFilters, '  joao   felix ')).toEqual([sample]);
    expect(filterCohort([sample], defaultCohortFilters, 'atletico madrid')).toEqual([sample]);
    expect(filterCohort([sample], {...defaultCohortFilters, league:'France'}, 'atletico madrid')).toEqual([]);
    expect(filterCohort([sample], {...defaultCohortFilters, league:'France', club:'Atlético  Madrid'}, 'felix')).toEqual([]);
  });

  it('bounds malformed external query parameters to the released eligibility', () => {
    expect(readCohortFilters(new URLSearchParams('minWideShare=300&minMinutes=invalid')))
      .toEqual({...defaultCohortFilters,minWideShare:100});
  });
});

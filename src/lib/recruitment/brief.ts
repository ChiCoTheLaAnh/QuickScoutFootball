import { z } from 'zod';
import { historicalMetrics, maxComparisonPlayers } from './analyticsState';
import { defaultCohortFilters, filterCohort } from './cohort';
import type { Player } from './wyscout';

export const briefSessionKey = 'quickscout.recruitment-brief.v1';

const criterion = z.object({
  metric: z.enum(historicalMetrics),
  minimum: z.number().nonnegative(),
  required: z.boolean(),
});
const criteria = z.object({
  objective: z.string(),
  profile: z.string(),
  mode: z.enum(['role-first', 'replacement']),
  reference: z.number().int().positive().nullable(),
  league: z.string(),
  club: z.string(),
  minMinutes: z.number().int().min(defaultCohortFilters.minMinutes),
  sortMetric: z.enum(historicalMetrics),
  metrics: z.array(criterion),
  feasibility: z.string(),
  mandatoryFeasibility: z.boolean(),
});
export const briefSchema = z.object({
  version: z.literal(1),
  evidence: z.string(),
  criteria,
  comparison: z.array(z.number().int().positive()).max(maxComparisonPlayers).default([]),
  shortlist: z.array(z.object({
    id: z.number().int().positive(),
    savedCriteria: criteria,
    rationale: z.string(),
    notes: z.string(),
    videoQuestion: z.string(),
  })),
}).refine(({shortlist}) => new Set(shortlist.map(({id}) => id)).size === shortlist.length);

export type Brief = z.infer<typeof briefSchema>;
export type BriefCriteria = Brief['criteria'];

export function newBrief(evidence: string, reference: number | null): Brief {
  return {
    version: 1, evidence, shortlist: [], comparison: [],
    criteria: {
      objective: '', profile: '', mode: reference === null ? 'role-first' : 'replacement', reference,
      league: '', club: '', minMinutes: defaultCohortFilters.minMinutes,
      sortMetric: 'np_shots90', metrics: [], feasibility: '', mandatoryFeasibility: false,
    },
  };
}

export function restoreBrief(value: unknown, evidence: string, players: Player[]): Brief {
  const ids = new Set(players.map(player => player.id));
  const stored = z.looseObject({comparison: z.unknown().optional()}).parse(value);
  const comparison = Array.isArray(stored.comparison) ? stored.comparison : [];
  const selection = [...new Set(comparison.filter(
    (id): id is number => typeof id === 'number' && ids.has(id),
  ))].slice(0, maxComparisonPlayers);
  const brief = briefSchema.parse({...stored, comparison: selection});
  if (brief.evidence !== evidence || brief.shortlist.some(entry => !ids.has(entry.id))) {
    throw new Error('Saved evidence is unavailable');
  }
  if (brief.criteria.reference !== null && !ids.has(brief.criteria.reference)) {
    brief.criteria.reference = null;
  }
  return brief;
}

export function evaluateBrief(players: Player[], brief: BriefCriteria) {
  const scoped = filterCohort(players, {
    ...defaultCohortFilters, league: brief.league, club: brief.club, minMinutes: brief.minMinutes,
  }).filter(player => brief.mode !== 'replacement' || player.id !== brief.reference);
  return scoped.map(player => {
    const checks = brief.metrics.map(criterion => {
      const value = player.values[criterion.metric];
      return {
        ...criterion,
        outcome: value === null ? 'unavailable' as const
          : value >= criterion.minimum ? 'met' as const : 'below minimum' as const,
      };
    });
    const failed = checks.some(check => check.required && check.outcome === 'below minimum');
    const unresolved = brief.mandatoryFeasibility ||
      checks.some(check => check.required && check.outcome === 'unavailable');
    return { player, checks, status: failed ? 'excluded' as const : unresolved ? 'unresolved' as const : 'eligible' as const };
  });
}

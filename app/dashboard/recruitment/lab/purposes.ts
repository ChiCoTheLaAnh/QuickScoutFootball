import type { HistoricalMetric } from '@/src/lib/recruitment/analyticsState';

export const labPurposes = [
  {
    id: 'scoring', label: 'Scoring Output', x: 'np_shots90', y: 'npg90',
    question: 'Who shoots often and scores often from non-penalty situations?',
    interpretation: 'Compare non-penalty shot volume with non-penalty scoring output per 90.',
  },
  {
    id: 'creative-scoring', label: 'Creative Scorers', x: 'key_passes90', y: 'npg90',
    question: 'Who combines frequent key passes with frequent non-penalty goals?',
    interpretation: 'Compare Wyscout-tagged key-pass frequency with non-penalty scoring output per 90.',
  },
  {
    id: 'progression-creation', label: 'Progression & Creation', x: 'progressive90', y: 'key_passes90',
    question: 'Who frequently moves play forward by passing and records key passes?',
    interpretation: 'Compare completed open-play forward-progress passes with Wyscout-tagged key passes per 90.',
  },
  {
    id: 'progression-retention', label: 'Progression & Retention', x: 'progressive90', y: 'completion_pct',
    question: 'Who completes forward-progress passes frequently while maintaining high overall pass completion?',
    interpretation: 'Compare completed open-play forward-progress passes per 90 with overall pass completion across recorded passes.',
  },
  {
    id: 'two-way', label: 'Two-way Contribution', x: 'key_passes90', y: 'interceptions90',
    question: 'Who records both key passes and interceptions frequently?',
    interpretation: 'Compare Wyscout-tagged key passes and tagged interceptions per 90, two specific recorded actions.',
  },
] as const satisfies readonly {
  id: string;
  label: string;
  x: HistoricalMetric;
  y: HistoricalMetric;
  question: string;
  interpretation: string;
}[];

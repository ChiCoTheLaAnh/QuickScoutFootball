import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { CohortRule } from '../../src/lib/statistics/engine';
import { parseSnapshot, type StatisticalProviderAdapter } from '../../src/lib/statistics/snapshot';
import registry from './wyscout-registry.v1.json';

export const snapshotPath = '.tmp/statistical-foundation/wyscout.big-five.2017-18.v1.json';

export function wyscoutAdapter(path = snapshotPath): StatisticalProviderAdapter {
  return {
    async loadSnapshot() {
      const bytes = await readFile(path);
      if (createHash('sha256').update(bytes).digest('hex') !==
          'dbb5a7d334c77e812f8162f3b7052b81eb83d11b7f8cef2f48871a263f6c8341') {
        throw new Error('Wyscout snapshot checksum mismatch');
      }
      const snapshot = parseSnapshot(JSON.parse(bytes.toString('utf8')));
      if (snapshot.provider !== 'wyscout' || snapshot.datasetId !== 'wyscout.big-five.2017-18.v1' ||
          snapshot.sourceDigest !== '6e37e395927a7550d87a4933ccc6713516b4625eb778ed9cbc2182ddff71af48' ||
          JSON.stringify(snapshot.registry) !== JSON.stringify(registry)) {
        throw new Error('Unexpected Wyscout snapshot or metric registry');
      }
      return snapshot;
    },
  };
}

const defaults = {
  seasonId: 'wyscout:2017-18',
  minimumMinutes: 1200,
  minimumReferenceSize: 20,
  metricIds: registry.metrics.map(metric => metric.id),
};

export const cohorts: CohortRule[] = [
  { ...defaults, id: 'wyscout.forwards.v1', position: 'Forward' },
  { ...defaults, id: 'wyscout.midfielders.v1', position: 'Midfielder' },
  { ...defaults, id: 'wyscout.wide-forwards.v1', position: 'Forward', positionTag: 'wide-forward' },
];

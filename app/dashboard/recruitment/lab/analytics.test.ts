import { expect, it } from 'vitest';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import { histogram, scatterRows } from './analytics';

const data = loadStudy();
it('omits only unavailable measurements from scatter points', () => {
  expect(scatterRows(data.profiles,'np_shots90','npg90')).toHaveLength(151);
  expect(scatterRows(data.profiles,'np_shots90','completion_pct')).toHaveLength(152);
});
it('retains the full release bin edges after filtering and counts each observed value once', () => {
  for (const m of data.metrics) {
    const all = histogram(data.profiles,data.profiles,m.key);
    const filtered = histogram(data.profiles,data.profiles.slice(0,10),m.key);
    expect(filtered.map(b=>[b.low,b.high])).toEqual(all.map(b=>[b.low,b.high]));
    expect(new Set(all.flatMap(b=>b.players.map(p=>p.id))).size).toBe(m.n);
    expect(all.flatMap(b=>b.players)).toHaveLength(m.n);
    expect(all.at(-1)?.players.length).toBeGreaterThan(0);
  }
});

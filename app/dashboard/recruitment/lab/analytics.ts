import type { Player } from '@/src/lib/recruitment/wyscout';

export type MetricKey = keyof Player['values'];

export function scatterRows(players: Player[], x: MetricKey, y: MetricKey) {
  return players.flatMap(player => {
    const horizontal = player.values[x];
    const vertical = player.values[y];
    return horizontal === null || vertical === null ? [] : [{player, x: horizontal, y: vertical}];
  });
}

export function histogram(reference: Player[], filtered: Player[], metric: MetricKey) {
  const all = reference.flatMap(p => p.values[metric] ?? []);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const width = (max - min || 1) / 10;
  const bins = Array.from({length: 10}, (_, i) => ({
    low: min + i * width, high: i === 9 ? max : min + (i + 1) * width, players: [] as Player[],
  }));
  for (const player of filtered) {
    const value = player.values[metric];
    if (value !== null) {
      const index = bins.findIndex((bin, i) => value < bin.high || i === bins.length - 1);
      bins[index].players.push(player);
    }
  }
  return bins;
}

export function axisReference(reference: Player[], key: MetricKey) {
  const observed = reference.flatMap(player => player.values[key] ?? []).sort((a, b) => a - b);
  const count = observed.length;
  return {
    max: Math.max(1, Math.ceil(observed.at(-1) ?? 0)),
    median: count ? (observed[Math.floor((count - 1) / 2)] + observed[Math.floor(count / 2)]) / 2 : null,
  };
}

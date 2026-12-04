import { formatDelta, formatValue, metricDefinitions } from '@/src/lib/recruitment/playerAnalytics';
import type { AnalyticsState, HistoricalMetric } from '@/src/lib/recruitment/analyticsState';
import type { Player, Study } from '@/src/lib/recruitment/wyscout';

export type Metric = Study['metrics'][number];

export function Percentile({ value }: { value: number }) {
  return <span className="pa-percentile">
    <span className="pa-bar" aria-hidden="true"><span style={{ width: value + '%' }} /></span>
    <span>{formatValue(value,1)}<span className="sr-only"> percentile</span></span>
  </span>;
}

export function Measurement({ player, metric, display = 'both', reference }: {
  player: Player; metric: Metric; display?: AnalyticsState['display']; reference?: Player;
}) {
  const value = player.values[metric.key], percentile = player.percentiles[metric.key];
  const rawReference = reference?.values[metric.key], percentileReference = reference?.percentiles[metric.key];
  return <>
    {display !== 'percentile' && <span className="pa-raw">{formatValue(value)}
      {reference && <small>{value === null || rawReference == null ? 'Δ unavailable' : `Δ ${formatDelta(value-rawReference)} ${metric.unit === '%' ? 'percentage pts' : metric.unit}`}</small>}
    </span>}
    {display !== 'raw' && (percentile === null
      ? <small>Percentile unavailable</small>
      : <Percentile value={percentile} />)}
    {display !== 'raw' && reference && <small>{percentile === null || percentileReference == null
      ? 'Δ percentile unavailable' : `Δ ${formatDelta(percentile-percentileReference,1)} pp`}</small>}
  </>;
}

export function MetricList({ player, metrics, keys, definitions = false }: {
  player: Player; metrics: Metric[]; keys: HistoricalMetric[]; definitions?: boolean;
}) {
  return <dl className="pa-metric-list">{keys.map(key => {
    const metric = metrics.find(item=>item.key===key)!;
    return <div key={key}><dt>{definitions ? <details><summary>{metric.label} · {metric.unit}</summary>
      <p>{metricDefinitions[key]}</p></details> : <>{metric.label} · {metric.unit}</>}
      {definitions && <small>Reference N = {metric.n}</small>}</dt>
      <dd><Measurement player={player} metric={metric}/></dd></div>;
  })}</dl>;
}

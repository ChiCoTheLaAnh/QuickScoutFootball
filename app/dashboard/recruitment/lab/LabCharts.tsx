'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { Metric } from '@/app/analytics/Measurements';
import { formatValue } from '@/src/lib/recruitment/playerAnalytics';
import type { Player } from '@/src/lib/recruitment/wyscout';
import { axisReference, histogram, scatterRows } from './analytics';

export const metricLabel = (metric: Metric) => metric.label + (metric.unit === '%' ? ' (%)' : ' /90');

export function LabScatter({ reference, x, y, matching, filtered, selected, inspect }: {
  reference: Player[]; x: Metric; y: Metric; matching: Set<number>;
  filtered: boolean; selected: number | null; inspect: (id: number, trigger: string) => void;
}) {
  const rows = scatterRows(reference, x.key, y.key);
  const order = [...rows].sort((a,b) => a.x-b.x || a.y-b.y || a.player.id-b.player.id);
  const [cursor, setCursor] = useState<number | null>(null);
  const active = [cursor,selected].find(id => rows.some(row => row.player.id === id)) ?? order[0]?.player.id;
  const plot = useRef<HTMLDivElement>(null);
  const chooser = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState<typeof rows>([]);
  const touchOrigin = useRef<number | null>(null);
  const pointId = (id:number) => 'lab-point-' + id;

  useEffect(() => { if (nearby.length) chooser.current?.focus(); }, [nearby]);

  function onPointKey(event: KeyboardEvent<HTMLButtonElement>, id: number) {
    const index = order.findIndex(row => row.player.id === id);
    const end = order.length - 1;
    const next = {ArrowLeft:Math.max(0,index-1), ArrowRight:Math.min(end,index+1), Home:0, End:end}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    document.getElementById(pointId(order[next].player.id))?.focus();
  }

  function choose(id: number) {
    setNearby([]);
    setCursor(id);
    inspect(id,pointId(id));
  }

  function cancelChooser() {
    setNearby([]);
    if (touchOrigin.current !== null) document.getElementById(pointId(touchOrigin.current))?.focus();
  }

  function touchSelection(event: MouseEvent<HTMLDivElement>) {
    if (!(event.nativeEvent instanceof PointerEvent) || event.nativeEvent.pointerType !== 'touch') return;
    const bounds = plot.current!.getBoundingClientRect();
    const hits = rows.map(row => ({row, distance:Math.hypot(
      bounds.left + bounds.width * row.x / xAxis.max - event.clientX,
      bounds.bottom - bounds.height * row.y / yAxis.max - event.clientY,
    )})).filter(hit => hit.distance <= 12)
      .sort((a,b) => a.distance-b.distance || a.row.player.id-b.row.player.id);
    if (hits.length === 1) choose(hits[0].row.player.id);
    if (hits.length > 1) {
      touchOrigin.current = hits[0].row.player.id;
      setNearby(hits.map(hit => hit.row));
    }
  }
  const xAxis = axisReference(reference, x.key);
  const yAxis = axisReference(reference, y.key);
  const ticks = [0, 25, 50, 75, 100];

  return <div className="lab-plot">
    <div className="lab-axis-y">{metricLabel(y)}</div>
    <a className="lab-skip" href="#lab-inspector">Skip to player inspection</a>
    <div className="lab-grid" role="group" aria-label="Historical scatter plot" aria-describedby="lab-scatter-help"
      ref={plot} onClick={touchSelection}>
      {ticks.map(tick => <div key={tick} className="lab-grid-line" style={{ bottom: tick + '%' }}>
        <span>{formatValue(yAxis.max * tick / 100)}</span>
      </div>)}
      {ticks.map(tick => <div key={tick} className="lab-grid-v" data-origin={tick === 0} style={{ left: tick + '%' }}>
        <span>{formatValue(xAxis.max * tick / 100)}</span>
      </div>)}
      {xAxis.median !== null && <div className="lab-median lab-grid-v" aria-hidden="true"
        style={{ left: 100 * xAxis.median / xAxis.max + '%' }} />}
      {yAxis.median !== null && <div className="lab-median lab-grid-line" aria-hidden="true"
        style={{ bottom: 100 * yAxis.median / yAxis.max + '%' }} />}
      {rows.map(({ player, x: horizontal, y: vertical }) => {
        const outside = filtered && !matching.has(player.id);
        const description = [player.name, metricLabel(x) + ' ' + formatValue(horizontal),
          metricLabel(y) + ' ' + formatValue(vertical), outside ? 'Outside candidate filters' : ''].filter(Boolean).join(' · ');
        return <button key={player.id} id={pointId(player.id)} type="button" className="lab-point" tabIndex={player.id===active ? 0 : -1}
          style={{ left: 100 * horizontal / xAxis.max + '%', bottom: 100 * vertical / yAxis.max + '%' }}
          aria-pressed={selected === player.id} data-outside={outside}
          title={description} aria-label={description} onFocus={() => setCursor(player.id)}
          onKeyDown={event => onPointKey(event,player.id)} onClick={event => {
            if (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === 'touch') return;
            event.stopPropagation();
            choose(player.id);
          }} />;
      })}
    </div>
    <div className="lab-axis-x">{metricLabel(x)}</div>
    <p id="lab-scatter-help" className="lab-note">Use Left or Right to move through points, Home or End to jump, and Enter or Space to inspect. You can also inspect players using the observations below.</p>
    {nearby.length > 0 && <section ref={chooser} className="lab-nearby" role="region" aria-label="Nearby players"
      tabIndex={-1} onKeyDown={event => { if (event.key === 'Escape') cancelChooser(); }}>
      <h3>Nearby players</h3>
      <ul>{nearby.map(row => <li key={row.player.id}>
        <button type="button" onClick={() => choose(row.player.id)}>
          <strong>{row.player.name}</strong>
          <small>{metricLabel(x)} {formatValue(row.x)} · {metricLabel(y)} {formatValue(row.y)}</small>
        </button>
      </li>)}</ul>
      <button type="button" onClick={cancelChooser}>Cancel selection</button>
    </section>}
    <p className="lab-note">Dashed lines show reference medians. X {formatValue(xAxis.median)} {x.unit} · Y {formatValue(yAxis.median)} {y.unit}.</p>
    {filtered && <div className="lab-legend"><span><i /> Matching candidates</span><span><i /> Outside candidate filters</span></div>}
  </div>;
}

export function LabDistribution({ reference, metric, matching, filtered }: {
  reference: Player[]; metric: Metric; matching: Set<number>; filtered: boolean;
}) {
  const [selectedBin, setSelectedBin] = useState<number | null>(null);
  const bins = histogram(reference, reference, metric.key);
  const maxCount = Math.max(1, ...bins.map(bin => bin.players.length));
  const { median } = axisReference(reference, metric.key);

  return <>
    <p className="lab-note">Reference median {formatValue(median)} {metric.unit} · {metric.n} observed</p>
    <div className="lab-hist" role="group" aria-label="Fixed reference histogram">
      {bins.map((bin, index) => {
        const referenceCount = bin.players.length;
        const matchCount = bin.players.filter(player => matching.has(player.id)).length;
        const range = formatValue(bin.low) + ' to ' + formatValue(bin.high);
        return <button key={index} type="button" aria-pressed={selectedBin === index}
          aria-label={range + ', ' + referenceCount + ' reference, ' + matchCount + ' matching'}
          onClick={() => setSelectedBin(selectedBin === index ? null : index)}>
          <span className="lab-bar" data-filtered={filtered} style={{ height: 85 * referenceCount / maxCount + '%' }}>
            {filtered && <span className="lab-bar-match" style={{ height: referenceCount ? 100 * matchCount / referenceCount + '%' : '0%' }} />}
            <b>{referenceCount}</b>
          </span>
          <span className="lab-bin-label">{formatValue(bin.low, 1)}</span>
        </button>;
      })}
    </div>
    <div className="lab-axis-x">{metricLabel(metric)} · bin lower bound</div>
    {filtered && <div className="lab-legend"><span><i /> Matching candidates</span><span><i /> Full reference bin</span></div>}
    {selectedBin !== null && <p aria-live="polite">{formatValue(bins[selectedBin].low)} ≤ value {selectedBin === bins.length - 1 ? '≤' : '<'} {formatValue(bins[selectedBin].high)}</p>}
  </>;
}

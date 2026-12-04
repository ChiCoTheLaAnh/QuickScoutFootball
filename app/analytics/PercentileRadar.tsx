import type { Player, Study } from '@/src/lib/recruitment/wyscout';

const colors = ['#2563eb','#7e22ce','#9a3412'];
const dashes = [undefined,'8 4','2 4'];
export const radarLimit = 3;

export function hasRadarEvidence(player: Player, metrics: Study['metrics']) {
  return metrics.every(metric=>player.percentiles[metric.key]!==null);
}

export function PercentileRadar({ players, metrics }: { players: Player[]; metrics: Study['metrics'] }) {
  const series = players.filter(player=>hasRadarEvidence(player,metrics)).slice(0,radarLimit);
  const axes = {npg90:'NPG',np_shots90:'NP shots',sot90:'Shots on target',key_passes90:'Key passes',progressive90:'Forward passes',completion_pct:'Completion',interceptions90:'Interceptions'};
  const point = (index: number, radius: number) => {
    const angle = index*Math.PI*2/metrics.length-Math.PI/2;
    return [210+Math.cos(angle)*radius,138+Math.sin(angle)*radius];
  };
  const polygon = (radius: (index: number) => number) => metrics.map((_,index)=>point(index,radius(index)).join(',')).join(' ');
  if (!series.length) return <p>Select a complete profile to display radar geometry.</p>;
  return <figure className="pa-radar">
    <svg role="img" aria-label={`Fixed-reference percentile radar for ${series.map(player=>player.name).join(', ')}`} viewBox="22 8 390 248">
      {[25,50,75,100].map(radius=><polygon key={radius} points={polygon(()=>radius)} fill="none" stroke="#cbd5e1"/>)}
      {metrics.map((metric,index)=>{
        const [x,y] = point(index,120), [endX,endY] = point(index,100);
        return <g key={metric.key}><line x1={210} y1={138} x2={endX} y2={endY} stroke="#e2e8f0"/>
          <text x={x} y={y} textAnchor={index===0?'middle':x>210?'start':'end'} fill="#334155" fontSize={11}>{axes[metric.key]}</text></g>;
      })}
      {series.map((player,index)=><polygon key={player.id} data-series={player.name}
        points={polygon(axis=>player.percentiles[metrics[axis].key]!)} stroke={colors[index]} strokeDasharray={dashes[index]}
        fill={colors[index]} fillOpacity={0.07} strokeWidth={2.4}/>)}
    </svg>
    <figcaption><ul aria-label="Radar legend">{series.map((player,index)=><li key={player.id}>
      <svg width="24" height="10" aria-hidden="true"><line x1="0" x2="24" y1="5" y2="5" stroke={colors[index]} strokeDasharray={dashes[index]} strokeWidth="3"/></svg>
      {player.name} <small>({['solid','dashed','dotted'][index]})</small></li>)}</ul></figcaption>
  </figure>;
}

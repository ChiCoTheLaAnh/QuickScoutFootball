import Link from 'next/link';
import { Percentile } from '@/app/analytics/Measurements';
import { PlayerIdentity } from '@/app/analytics/PlayerIdentity';
import { formatDelta, formatValue } from '@/src/lib/recruitment/playerAnalytics';
import { similarityEvidence, type SimilarityCandidate } from '@/src/lib/recruitment/publicSimilarity';
import type { Player, Study } from '@/src/lib/recruitment/wyscout';

export function SimilarityEvidence({ reference, candidate, ranked, metrics, profileHref, focusHref, add, comparisonState }: {
  reference:Player; candidate:Player; ranked:SimilarityCandidate; metrics:Study['metrics'];
  profileHref:string; focusHref:string; add:() => void; comparisonState:'available'|'added'|'full';
}) {
  const features = similarityEvidence(metrics, reference, candidate, ranked.features);
  const ordered = [...features].sort((a,b) => a.contribution - b.contribution);
  const smallest = ordered[0];
  const largest = ordered.at(-1)!;
  return <>
    <div className="similarity-evidence-identities">
      <div><small>Reference</small><PlayerIdentity player={reference} compact /></div>
      <div><small>Candidate · overall rank {ranked.rank}</small><PlayerIdentity player={candidate} compact /></div>
    </div>
    <div className="pa-actions similarity-actions">
      <Link href={profileHref}>Open candidate profile</Link>
      <Link href={focusHref}>Compare with Reference</Link>
      <button type="button" onClick={add} disabled={comparisonState !== 'available'}>
        {comparisonState === 'added' ? 'Added to Comparison' : 'Add to Comparison'}
      </button>
      {comparisonState === 'full' && <small>All five comparison slots are in use.</small>}
    </div>
    {ranked.distance === 0 ? <p>The seven released measurements are identical. All weighted contributions are zero.</p>
      : <p><strong>Least contribution:</strong> {smallest.metric.label}. <strong>Most contribution:</strong> {largest.metric.label}.</p>}
    <div className="pa-table similarity-feature-table" role="region" aria-label="Scrollable feature evidence" tabIndex={0}>
      <table aria-label="Feature evidence">
        <thead><tr><th scope="col">Measurement</th><th scope="col">Reference</th><th scope="col">Candidate</th>
          <th scope="col">Raw difference</th><th scope="col">Contribution <small>to distance²</small></th></tr></thead>
        <tbody>{features.map(row => <tr key={row.metric.key}>
          <th scope="row">{row.metric.label} <small>{row.metric.unit} · Reference N = {row.metric.n}</small></th>
          <td><span className="pa-raw">{formatValue(row.referenceValue,6)}</span>
            {row.referencePercentile === null ? 'Percentile unavailable' : <Percentile value={row.referencePercentile} />}</td>
          <td><span className="pa-raw">{formatValue(row.candidateValue,6)}</span>
            {row.candidatePercentile === null ? 'Percentile unavailable' : <Percentile value={row.candidatePercentile} />}</td>
          <td>{row.difference === null ? 'Unavailable' :
            `${formatDelta(row.difference,6)} ${row.metric.unit === '%' ? 'percentage points' : row.metric.unit}`}</td>
          <td>{row.contribution === 0 ? '0' : Number(row.contribution.toPrecision(5)).toString()}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}

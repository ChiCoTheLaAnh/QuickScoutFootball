import Link from 'next/link';
import type { AnalyticsState } from '@/src/lib/recruitment/analyticsState';
import { historicalStudyHref } from '@/src/lib/recruitment/historicalStudyState';

export default function StudyAttribution({state}: {state: AnalyticsState}) {
  return (
    <footer className="study-attribution">
      <p>
        Wyscout event data · 2017/18 ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </p>
      <p>
        QuickScout aggregated the events into season measurements and calculated the published percentiles.
        {' '}<a href="https://doi.org/10.1038/s41597-019-0247-7">Pappalardo et al. (2019)</a>
        {' · '}<Link href={historicalStudyHref(state,true)}>Study methods and source credits</Link>
      </p>
    </footer>
  );
}

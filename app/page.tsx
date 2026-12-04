import { Suspense } from 'react';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import { Overview } from './analytics/Overview';

export const metadata = { title: 'Performance overview · QuickScout Football' };

export default function Page() {
  return <Suspense fallback={<main className="v5-overview"><h1>Performance overview</h1><p>Loading published observations…</p></main>}>
    <Overview study={loadStudy()} />
  </Suspense>;
}

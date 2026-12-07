import { Suspense } from 'react';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import { SimilarityDiscovery } from './SimilarityDiscovery';
import '@/app/analytics/playerAnalytics.css';
import './similarity.css';

export const metadata = { title: 'Similarity Discovery · QuickScout Football' };

export default function SimilarityPage() {
  return <Suspense fallback={<p>Loading historical player profiles…</p>}>
    <SimilarityDiscovery study={loadStudy()} />
  </Suspense>;
}

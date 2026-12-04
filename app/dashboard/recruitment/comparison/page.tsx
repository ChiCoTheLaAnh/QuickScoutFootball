import { Suspense } from 'react';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import { PlayerComparison } from './PlayerComparison';

export const metadata = { title:'Player Comparison · QuickScout Football' };

export default function ComparisonPage() {
  return <Suspense fallback={<p>Loading comparison…</p>}><PlayerComparison study={loadStudy()}/></Suspense>;
}

import { Suspense } from 'react';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import Explorer from './Explorer';

export const metadata = {title: 'Player Explorer · QuickScout Football'};

export default function ExplorerPage() {
  const study = loadStudy();
  return <Suspense fallback={<p>Loading cohort explorer…</p>}>
    <Explorer players={study.profiles} targetId={study.targetId}/>
  </Suspense>;
}

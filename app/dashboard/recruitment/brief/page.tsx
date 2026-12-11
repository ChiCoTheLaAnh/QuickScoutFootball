import { Suspense } from 'react';
import { loadStudy, releaseHash } from '@/src/lib/recruitment/wyscout';
import { BriefWorkspace } from './BriefWorkspace';

export const metadata = { title: 'Recruitment Brief · QuickScout Football' };

export default function BriefPage() {
  const study = loadStudy();
  return <Suspense fallback={<main className="v5-overview"><h1>Recruitment brief</h1><p>Loading brief…</p></main>}>
    <BriefWorkspace study={study} evidence={releaseHash} />
  </Suspense>;
}

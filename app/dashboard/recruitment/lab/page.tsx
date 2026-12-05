import { Suspense } from 'react';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import LabWorkspace from './LabWorkspace';
import '@/app/analytics/playerAnalytics.css';
import './lab.css';

export const metadata = {title: 'Data Lab · QuickScout Football'};

export default function LabPage() {
  return <Suspense fallback={<main>Loading cohort measurements…</main>}><LabWorkspace data={loadStudy()}/></Suspense>;
}

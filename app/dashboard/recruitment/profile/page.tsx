import { Suspense } from 'react';
import { loadStudy } from '@/src/lib/recruitment/wyscout';
import { PlayerProfile } from './PlayerProfile';

export const metadata = { title:'Player Profile · QuickScout Football' };

export default function ProfilePage() {
  return <Suspense fallback={<p>Loading player profile…</p>}><PlayerProfile study={loadStudy()}/></Suspense>;
}

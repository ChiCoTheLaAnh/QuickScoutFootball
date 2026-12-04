'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { analyticsHref, readAnalyticsState } from '@/src/lib/recruitment/analyticsState';
import './analytics/shell.css';

const study = '/dashboard/recruitment';

export function WorkspaceNav() {
  const path = usePathname();
  const search = useSearchParams();
  const state = readAnalyticsState(new URLSearchParams(search.toString()));
  const tab = search.get('tab');
  const methods = search.get('view') === 'methods';
  const demo = search.get('demo') === '1';
  const recruitment = ['/dashboard','/recommender',study + '/v3'].includes(path) || demo;
  const area = methods ? 'Resources' : recruitment ? 'Recruitment' : 'Analytics';
  const sections = [
    { name:'Overview', href:analyticsHref('/',state), active:path==='/' },
    { name:'Player Explorer', href:analyticsHref(study+'/explorer',state), active:path===study+'/explorer' || path===study+'/profile' },
    { name:'Comparison', href:analyticsHref(study+'/comparison',state), active:path===study+'/comparison' || (path===study && tab==='comparison' && !methods && !demo) },
    { name:'Similarity', href:analyticsHref(study,state), active:path===study && !tab && !methods && !demo },
    { name:'Data Lab', href:analyticsHref(study+'/lab',state), active:path===study+'/lab' },
  ];
  return <header className="v5-shell">
    <a className="v5-skip" href="#workspace-content">Skip to content</a>
    <div className="v5-top">
      <Link href={analyticsHref('/',state)} className="v5-brand"><span aria-hidden="true">Q</span> QuickScout Football</Link>
      <nav aria-label="Product areas">
        <Link href={analyticsHref('/',state)} aria-current={area==='Analytics' ? 'true' : undefined}>Analytics</Link>
        <details><summary className={area==='Recruitment' ? 'v5-current' : undefined}>Recruitment</summary>
          <div className="v5-menu"><Link href="/recommender">Player recommender</Link><Link href="/dashboard">Scouting dashboard</Link>
            <Link href={study+'?demo=1'}>Synthetic decision brief</Link><Link href={study+'/v3'}>Synthetic workspace V3</Link></div>
        </details>
        <details><summary className={area==='Resources' ? 'v5-current' : undefined}>Resources</summary>
          <div className="v5-menu"><Link href={study}>Historical Salah study</Link><Link href={study+'?view=methods'}>Study methods and coverage</Link></div>
        </details>
      </nav>
    </div>
    <nav className="v5-sections" aria-label="Analytics navigation">
      {sections.map(({name,href,active}) => <Link key={name} href={href} aria-current={active ? 'page' : undefined}>{name}</Link>)}
    </nav>
  </header>;
}

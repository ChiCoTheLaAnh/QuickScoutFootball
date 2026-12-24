'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { analyticsHref, readAnalyticsState } from '@/src/lib/recruitment/analyticsState';
import { historicalStudyHref, readHistoricalStudyAnalyticsState } from '@/src/lib/recruitment/historicalStudyState';
import { briefPath } from '@/src/lib/recruitment/playerAnalytics';
import './analytics/shell.css';

const study = '/dashboard/recruitment';
const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function WorkspaceNav() {
  // A sibling link can change the route before this Suspense boundary hydrates.
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const path = usePathname();
  const search = useSearchParams();
  const params = new URLSearchParams(search);
  const state = path === study ? readHistoricalStudyAnalyticsState(params) : readAnalyticsState(params);
  const demo = path === study && search.get('demo') === '1';
  const recruitment = ['/dashboard','/recommender',study + '/v3',briefPath].includes(path) || demo;
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const element = menu.current;
    if (!element) return;
    const dismiss = (event: Event) => {
      if (!element.contains(event.target as Node)) element.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && element.open) {
        element.open = false;
        element.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const sections = [
    { name:'Overview', href:analyticsHref('/',state), active:path==='/' },
    { name:'Player Explorer', href:analyticsHref(study+'/explorer',state), active:path===study+'/explorer' || path===study+'/profile' },
    { name:'Comparison', href:analyticsHref(study+'/comparison',state), active:path===study+'/comparison' },
    { name:'Similarity', href:analyticsHref(study+'/similarity',state), active:path===study+'/similarity' },
    { name:'Data Lab', href:analyticsHref(study+'/lab',state), active:path===study+'/lab' },
  ];
  return <header className="v5-shell">
    <a className="v5-skip" href="#workspace-content">Skip to content</a>
    <div className="v5-top">
      <Link href={analyticsHref('/',state)} className="v5-brand"><span aria-hidden="true">Q</span> QuickScout Football</Link>
    <nav className="v5-sections" aria-label="Analytics navigation">
      {sections.map(({name,href,active}) => <Link key={name} href={href} aria-current={hydrated && active ? 'page' : undefined}>{name}</Link>)}
    </nav>
      <nav aria-label="Product areas">
        <details ref={menu}>
          <summary className={hydrated && (recruitment || path === study) ? 'v5-current' : undefined}>More</summary>
          <div className="v5-menu" onClick={event => {
            if ((event.target as Element).closest('a') && menu.current) menu.current.open = false;
          }}>
            <Link prefetch={false} href={briefPath}>Recruitment brief</Link>
            <Link href={analyticsHref('/recommender',state)}>Player recommender</Link>
            <Link href={analyticsHref('/dashboard',state)}>Scouting dashboard</Link>
            <Link href={historicalStudyHref(state)}>Historical Salah study</Link>
            <Link href={historicalStudyHref(state,true)}>Study methods and coverage</Link>
            <details>
              <summary>Synthetic demos</summary>
              <Link href={historicalStudyHref(state)+'&demo=1'}>Synthetic decision brief</Link>
              <Link href={analyticsHref(study+'/v3',state)}>Synthetic workspace V3</Link>
            </details>
          </div>
        </details>
      </nav>
    </div>
  </header>;
}

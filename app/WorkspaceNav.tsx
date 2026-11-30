'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

const study = '/dashboard/recruitment';
const primary = [
  ['Recruitment', study],
  ['Player Explorer', study + '/explorer'],
  ['Data Lab', study + '/lab'],
];
const tools = [
  ['Player recommender', '/', 'Provider / seed'],
  ['Scouting dashboard', '/dashboard', 'Provider / seed'],
  ['Decision brief', study + '?demo=1', 'Synthetic'],
  ['Scouting workspace V3', study + '/v3', 'Synthetic'],
];

export function WorkspaceNav() {
  const path = usePathname();
  const query = useSearchParams();
  const isDemo = path === study && query.get('demo') === '1';
  const methods = path === study && query.get('view') === 'methods' && !isDemo;
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(event: PointerEvent) {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    }
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return <header className="workspace-header">
    <a className="skip-workspace" href="#workspace-content">Skip to content</a>
    <div className="workspace-bar">
      <Link className="workspace-brand" href={study} aria-label="QuickScout Football recruitment">
        <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="none">
          <rect x="1" y="1" width="30" height="30" rx="8" fill="#153d31"/>
          <path d="M7 21V10h16v11H7Zm8-11v11" stroke="#8de7b8" strokeWidth="1.6"/>
          <circle cx="15" cy="15.5" r="3" stroke="#8de7b8" strokeWidth="1.6"/>
          <path d="m21 20 5 5" stroke="#8de7b8" strokeWidth="2.4" strokeLinecap="round"/>
        </svg>
        <span>QuickScout <span className="brand-football">Football</span></span>
      </Link>
      <nav className="workspace-primary" aria-label="Primary navigation">
        {primary.map(([name, href]) => <Link key={href} href={href} aria-current={path === href && !isDemo && !methods ? 'page' : undefined}>{name}</Link>)}
      </nav>
      <div className="workspace-secondary">
        <Link className="workspace-methods" href={study + '?view=methods'} aria-current={methods ? 'page' : undefined}>Study methods</Link>
        <details ref={menu} className="workspace-tools" onKeyDown={event => {
          if (event.key === 'Escape' && menu.current?.open) {
            menu.current.open = false;
            menu.current.querySelector('summary')?.focus();
          }
        }}>
          <summary>Other tools <span aria-hidden="true">⌄</span></summary>
          <nav aria-label="Other tools">{tools.map(([name, href, source]) =>
            <Link key={href} href={href} onClick={() => { if (menu.current) menu.current.open = false; }}>
              <span>{name}</span><small>{source}</small>
            </Link>)}</nav>
        </details>
      </div>
    </div>
  </header>;
}

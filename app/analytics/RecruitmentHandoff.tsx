'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { analyticsHref, readAnalyticsState } from '@/src/lib/recruitment/analyticsState';
import { historicalStudyHref, readHistoricalStudyAnalyticsState } from '@/src/lib/recruitment/historicalStudyState';
import { studyPath } from '@/src/lib/recruitment/playerAnalytics';

interface HandoffProps {
  href: '/dashboard' | '/recommender' | typeof studyPath | `${typeof studyPath}/v3` | `${typeof studyPath}?demo=1`;
  className?: string;
  children: ReactNode;
}

function StatefulHandoff({ href, ...props }: HandoffProps) {
  const params = new URLSearchParams(useSearchParams());
  const path = usePathname();
  const state = path === studyPath ? readHistoricalStudyAnalyticsState(params) : readAnalyticsState(params);
  const destination = href === studyPath ? historicalStudyHref(state)
    : href === studyPath + '?demo=1' ? historicalStudyHref(state) + '&demo=1'
    : analyticsHref(href,state);
  return <Link href={destination} {...props} />;
}

export function RecruitmentHandoff(props: HandoffProps) {
  return <Suspense fallback={<Link {...props} />}>
    <StatefulHandoff {...props} />
  </Suspense>;
}

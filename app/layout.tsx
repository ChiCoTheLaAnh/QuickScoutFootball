import './globals.css';
import type { Metadata } from 'next';
import { ReactNode, Suspense } from 'react';
import { WorkspaceNav } from './WorkspaceNav';

export const metadata: Metadata = {
  title: 'QuickScout Football',
  description: 'Explore 2017/18 wide-forward performance, compare historical profiles, and prepare a shortlist for video review.'
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body><Suspense><WorkspaceNav /></Suspense><div id="workspace-content" tabIndex={-1}>{children}</div></body>
    </html>
  );
}

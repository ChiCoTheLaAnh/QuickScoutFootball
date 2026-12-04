import Link from 'next/link';
import type { Player } from '@/src/lib/recruitment/wyscout';

export function PlayerIdentity({ player, href }: { player: Player; href: string }) {
  const initials = player.name.split(/\s+/).slice(0, 2).map(part => part.replace(/[^\p{L}]/gu, '').charAt(0)).join('').toUpperCase();
  return <div className="v5-identity">
    <span className="v5-initials" aria-hidden="true">{initials || '—'}</span>
    <div><Link href={href}>{player.name}</Link>
      <small>{player.clubs.map(club => club.name + ' · ' + club.league).join(' / ')}</small>
      <small>2017/18 · Historical wide-forward cohort</small>
    </div>
  </div>;
}

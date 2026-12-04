import Link from 'next/link';
import type { Player } from '@/src/lib/recruitment/wyscout';

export function PlayerIdentity({ player, href, compact = false, onSelect, selected }: {
  player: Player; href?: string; compact?: boolean; onSelect?: () => void; selected?: boolean;
}) {
  const initials = player.name.split(/\s+/).slice(0, 2).map(part => part.replace(/[^\p{L}]/gu, '').charAt(0)).join('').toUpperCase();
  return <div className="v5-identity">
    <span className="v5-initials" aria-hidden="true">{initials || '—'}</span>
    <div>{onSelect
      ? <button id={'inspect-player-'+player.id} className="pa-player-trigger" type="button" onClick={onSelect} aria-expanded={selected} aria-controls={selected ? 'quick-inspector' : undefined}>{player.name}</button>
      : href ? <Link href={href}>{player.name}</Link> : <strong>{player.name}</strong>}
      <small>{player.clubs.map(club => club.name + ' · ' + club.league).join(' / ')}</small>
      {!compact && <small>2017/18 · Historical wide-forward cohort</small>}
    </div>
  </div>;
}

import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { PixelIcon } from '@/pixel/PixelIcon';

const TABS = [
  { to: '/', label: 'Today', icon: 'list', end: true },
  { to: '/quests', label: 'Quests', icon: 'scroll', end: false },
  { to: '/world', label: 'Battle', icon: 'sword', end: false },
  { to: '/shop', label: 'Shop', icon: 'bag', end: false },
  { to: '/hero', label: 'Hero', icon: 'person', end: false },
];

export function TabBar() {
  return (
    <nav className="sticky bottom-0 z-30 border-t-[3px] border-wood-dark bg-panel/95 pad-safe-bottom backdrop-blur">
      <div className="mx-auto flex max-w-xl items-stretch justify-around">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              cn(
                'flex flex-1 flex-col items-center gap-0.5 py-2 transition-colors active:scale-95',
                isActive ? 'text-gold' : 'text-parchment/50',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={cn('transition-transform', isActive ? 'scale-110' : 'opacity-80')}>
                  <PixelIcon name={t.icon} size={22} />
                </span>
                <span className="font-ui text-[9px] uppercase tracking-wide">{t.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

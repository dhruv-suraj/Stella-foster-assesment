'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface SidebarItem {
  label: string;
  href: string;
}

interface SidebarProps {
  items: SidebarItem[];
  activeHref?: string;
}

export default function Sidebar({ items, activeHref }: SidebarProps) {
  const pathname = usePathname();
  const resolvedActive = activeHref ?? pathname;

  return (
    <aside className="flex w-64 flex-col bg-background-secondary/90 backdrop-blur-md">
      <div className="border-b border-border-default px-6 py-6">
        <div className="text-xs uppercase tracking-[0.4em] text-text-secondary">Grahm Bell</div>
        <div className="mt-2 text-lg font-semibold text-text-primary">Control Center</div>
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-2 py-4">
        {items.map((item) => {
          const isActive = resolvedActive === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex items-center gap-3 rounded-button px-5 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-white/5 text-accent-primary'
                  : 'text-text-secondary hover:bg-white/5 hover:text-text-primary'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-2 h-[calc(100%-1rem)] w-1 rounded-full bg-gradient-to-b from-accent-primary to-accent-secondary" />
              )}
              <span className="pl-1">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="px-6 pb-6 text-xs text-text-secondary/80">© {new Date().getFullYear()} Grahm Bell Platform</div>
    </aside>
  );
}

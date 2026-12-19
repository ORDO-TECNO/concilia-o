'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ListChecks,
  FileBarChart,
  Wand2,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/logo';

// DFC fica fora do menu por enquanto (oculta, não removida — ver CLAUDE.md).
// Importar foi incorporado como aba dentro de Lançamentos. KPI não existe —
// o Dashboard já cobre a necessidade de indicadores rápidos.
const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, tour: 'nav-dashboard' },
  { href: '/lancamentos', label: 'Lançamentos', icon: ListChecks, tour: 'nav-lancamentos' },
  { href: '/relatorios', label: 'Relatórios', icon: FileBarChart, tour: 'nav-relatorios' },
  { href: '/regras', label: 'Regras', icon: Wand2, tour: 'nav-regras' },
  { href: '/cadastros', label: 'Cadastros', icon: Settings, tour: 'nav-cadastros' },
];

function closeMobileDrawer() {
  const toggle = document.getElementById('app-drawer');
  if (toggle instanceof HTMLInputElement) toggle.checked = false;
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-60 flex-col border-r border-base-300 bg-base-100">
      <div className="flex items-center px-5 py-5">
        <Logo size={30} title="Ledger" />
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const active = pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              data-tour={item.tour}
              onClick={closeMobileDrawer}
              className={cn(
                'group relative flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-base-200 hover:text-base-content',
                active && 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary',
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
              )}
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-5 py-4 text-[11px] text-muted-foreground/70">
        Fase 1 · MVP
      </div>
    </aside>
  );
}

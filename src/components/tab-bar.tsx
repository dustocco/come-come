"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Barra de 4 abas, fixa no rodapé.
 *
 * O `env(safe-area-inset-bottom)` não é detalhe estético: sem ele, num iPhone
 * com o app instalado, a barra fica por baixo do indicador de home e os botões
 * das pontas viram inatingíveis.
 */

const TABS = [
  { href: "/", label: "Hoje", Icon: TodayIcon },
  { href: "/planejamento", label: "Planejar", Icon: PlanIcon },
  { href: "/dispensa", label: "Dispensa", Icon: PantryIcon },
  { href: "/perfil", label: "Perfil", Icon: ProfileIcon },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/85 backdrop-blur-lg"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto flex max-w-lg">
        {TABS.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-15 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors ${
                  active ? "text-accent" : "text-text-faint hover:text-text-muted"
                }`}
              >
                <Icon active={active} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/*
 * Ícones inline em vez de biblioteca. São quatro, nunca vão mudar, e uma
 * dependência de ícones custa mais bytes do que estas linhas.
 */

interface IconProps {
  active: boolean;
}

function iconProps(active: boolean) {
  return {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: active ? 2.2 : 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
}

function TodayIcon({ active }: IconProps) {
  return (
    <svg {...iconProps(active)}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
    </svg>
  );
}

function PlanIcon({ active }: IconProps) {
  return (
    <svg {...iconProps(active)}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3.5v3M16 3.5v3" />
    </svg>
  );
}

function PantryIcon({ active }: IconProps) {
  return (
    <svg {...iconProps(active)}>
      <path d="M5 8.5h14v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5z" />
      <path d="M8.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  );
}

function ProfileIcon({ active }: IconProps) {
  return (
    <svg {...iconProps(active)}>
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

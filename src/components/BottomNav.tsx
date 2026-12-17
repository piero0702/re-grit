"use client";

import { BarChart3, CalendarCheck, FolderOpen, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Hoy", Icon: CalendarCheck },
  { href: "/stats", label: "Stats", Icon: BarChart3 },
  { href: "/groups", label: "Grupos", Icon: FolderOpen },
  { href: "/settings", label: "Ajustes", Icon: Settings },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-(--screen-bottom) z-30 border-t border-border bg-surface/90 backdrop-blur-xl pb-safe">
      <div className="mx-auto flex max-w-xl justify-around pt-2">
        {tabs.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex w-20 flex-col items-center gap-0.5 text-[11px] font-medium ${active ? "text-accent" : "text-muted"}`}
            >
              <Icon className="size-6" strokeWidth={active ? 2.4 : 1.8} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

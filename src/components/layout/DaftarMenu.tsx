"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENU, menuAktif } from "./menu";

export function DaftarMenu({ saatPilih }: { saatPilih?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama">
      <ul className="space-y-1">
        {MENU.map(({ href, label, ikon: Ikon }) => {
          const aktif = menuAktif(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={saatPilih}
                aria-current={aktif ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition ${
                  aktif
                    ? "bg-sidebar-aktif font-medium text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Ikon className="size-5 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

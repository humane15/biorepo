"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Peran } from "@/types/database";
import { menuAktif, menuUntuk } from "./menu";

export function DaftarMenu({ peran }: { peran: Peran }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama">
      <ul className="space-y-0.5">
        {menuUntuk(peran).map(({ href, label, ikon: Ikon }) => {
          const aktif = menuAktif(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors ${
                  aktif
                    ? "bg-grafit-naik font-medium text-es"
                    : "text-es-redup hover:bg-grafit-naik/60 hover:text-es"
                }`}
              >
                <Ikon className="size-[18px] shrink-0" aria-hidden />
                <span className="flex-1">{label}</span>
                {/* Penanda aktif: satu "well" menyala */}
                {aktif && <span className="size-2 rounded-full bg-apel" aria-hidden />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

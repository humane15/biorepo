"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Peran } from "@/types/database";
import { menuAktif, menuUntuk } from "./menu";

export function DaftarMenu({ peran }: { peran: Peran }) {
  return <MenuTanpaAlamat peran={peran} pathname={usePathname()} />;
}

/** `pathname` null: alamat belum diketahui, jadi tidak ada menu yang ditandai aktif. */
export function MenuTanpaAlamat({ peran, pathname = null }: { peran: Peran; pathname?: string | null }) {
  return (
    <nav aria-label="Menu utama">
      <ul className="space-y-0.5">
        {menuUntuk(peran).map(({ href, label, ikon: Ikon }) => {
          const aktif = pathname !== null && menuAktif(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] transition-colors ${
                  aktif
                    ? "bg-awan font-semibold text-tinta"
                    : "font-medium text-teks hover:bg-sorot"
                }`}
              >
                <Ikon className="size-[18px] shrink-0" aria-hidden />
                <span className="flex-1">{label}</span>
                {/* Penanda aktif: satu "well" menyala */}
                {aktif && <span className="size-2 rounded-full bg-merah" aria-hidden />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

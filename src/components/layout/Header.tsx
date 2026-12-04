import type { ReactNode } from "react";
import { MenuMobile } from "./MenuMobile";

export function Header({ menuBawah, kanan }: { menuBawah: ReactNode; kanan: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-header px-4 text-white shadow-sm lg:px-6">
      <MenuMobile bawah={menuBawah} />
      <h1 className="flex min-w-0 items-center gap-2 font-bold tracking-tight">
        <span className="truncate text-base sm:hidden">SIGAP-BIO · Freezer C2</span>
        <span className="hidden truncate text-lg sm:inline xl:text-xl">
          BIOREPOSITORI LABKESMAS - FREEZER C2 (-80°C)
        </span>
        <span className="size-2.5 shrink-0 rounded-full bg-teal-400" aria-hidden />
      </h1>
      {/* Kotak pencarian sampel / barcode ditambahkan di Tahap 3. */}
      <div className="ml-auto flex items-center gap-2">{kanan}</div>
    </header>
  );
}

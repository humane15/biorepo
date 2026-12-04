import type { ReactNode } from "react";
import { MenuMobile } from "./MenuMobile";

export function Header({ menuBawah, kanan }: { menuBawah: ReactNode; kanan: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-garis bg-grafit/90 px-4 backdrop-blur sm:px-6">
      <MenuMobile bawah={menuBawah} />
      <div className="flex min-w-0 items-baseline gap-3">
        <p className="truncate font-medium text-es">Biorepositori Labkesmas</p>
        <p className="hidden shrink-0 text-sm text-es-redup sm:block">Freezer C2, −80 °C</p>
      </div>
      {/* Kotak pencarian sampel / barcode ditambahkan di Tahap 3. */}
      <div className="ml-auto flex items-center gap-2">{kanan}</div>
    </header>
  );
}

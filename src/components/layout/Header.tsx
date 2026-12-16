import type { ReactNode } from "react";
import { MenuMobile } from "./MenuMobile";
import { PencarianSampel } from "./PencarianSampel";

export function Header({
  menu,
  menuBawah,
  kanan,
}: {
  menu: ReactNode;
  menuBawah: ReactNode;
  kanan: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-garis-kuat permukaan-main px-4 sm:px-6">
      <MenuMobile menu={menu} bawah={menuBawah} />
      <div className="hidden min-w-0 items-baseline gap-3 xl:flex">
        <p className="truncate font-medium text-teks">Biorepositori Labkesmas</p>
        <p className="shrink-0 text-sm text-teks">Freezer C2, −80 °C</p>
      </div>
      <div className="flex min-w-0 flex-1 justify-center xl:justify-end">
        <PencarianSampel />
      </div>
      <div className="flex shrink-0 items-center gap-2">{kanan}</div>
    </header>
  );
}

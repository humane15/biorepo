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
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 permukaan-langit px-4 sm:px-6 lg:pl-5">
      <MenuMobile menu={menu} bawah={menuBawah} />
      <div className="flex min-w-0 flex-1">
        <PencarianSampel />
      </div>
      <div className="flex shrink-0 items-center gap-2">{kanan}</div>
    </header>
  );
}

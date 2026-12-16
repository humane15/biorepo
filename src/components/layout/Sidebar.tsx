import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { LogoBlkm } from "@/components/LogoBlkm";

/** Sidebar tetap untuk layar laptop (lg ke atas). Di tablet diganti MenuMobile. */
export function Sidebar({ menu, bawah }: { menu: ReactNode; bawah: ReactNode }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col permukaan-langit lg:flex">
      <div className="flex h-20 items-center px-6">
        <Logo />
      </div>
      <div className="flex-1 overflow-y-auto px-3.5 py-2">{menu}</div>
      <div className="px-5 pb-4">
        <LogoBlkm className="h-11 w-auto rounded-xl bg-awan px-3 py-2" />
      </div>
      <div className="px-5 pb-5">{bawah}</div>
    </aside>
  );
}

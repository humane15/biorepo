import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { DaftarMenu } from "./DaftarMenu";

/** Sidebar tetap untuk layar laptop (lg ke atas). Di tablet diganti MenuMobile. */
export function Sidebar({ bawah }: { bawah: ReactNode }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-garis bg-grafit lg:flex">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <DaftarMenu />
      </div>
      <div className="border-t border-garis px-4 py-4">{bawah}</div>
    </aside>
  );
}

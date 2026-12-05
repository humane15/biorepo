"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LogoBlkm } from "@/components/LogoBlkm";

/** Tombol menu + laci samping untuk tablet dan layar kecil. */
export function MenuMobile({ menu, bawah }: { menu: ReactNode; bawah: ReactNode }) {
  const [buka, setBuka] = useState(false);

  useEffect(() => {
    if (!buka) return;
    const tutupDenganEsc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", tutupDenganEsc);
    return () => window.removeEventListener("keydown", tutupDenganEsc);
  }, [buka]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label="Buka menu"
        aria-expanded={buka}
        className="-ml-2 rounded-lg p-2 text-es hover:bg-grafit-naik"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      {buka && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setBuka(false)}
            className="absolute inset-0 bg-black/60"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-garis bg-grafit">
            <div className="flex h-16 items-center justify-between px-5">
              <Logo />
              <button
                type="button"
                onClick={() => setBuka(false)}
                aria-label="Tutup menu"
                className="-mr-2 rounded-lg p-2 text-es-redup hover:bg-grafit-naik hover:text-es"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {/* Menutup laci saat salah satu tautan menu diklik. */}
            <div
              className="flex-1 overflow-y-auto px-3 py-4"
              onClick={(e) => (e.target as HTMLElement).closest("a") && setBuka(false)}
            >
              {menu}
            </div>
            <div className="px-5 pb-4">
              <LogoBlkm className="h-7 w-auto" />
            </div>
            <div className="border-t border-garis px-4 py-4">{bawah}</div>
          </aside>
        </div>
      )}
    </div>
  );
}

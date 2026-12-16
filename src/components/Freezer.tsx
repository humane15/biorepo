"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { geserBox, kelompokRak, kunciBox, type PosisiBox } from "@/lib/freezer";
import { STRUKTUR } from "@/lib/lokasi";
import { urlPeta } from "@/lib/peta";
import type { PosisiRak, RakPenyakit } from "@/lib/rak";

const urutan = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const SHELF = urutan(STRUKTUR.shelf).reverse();

type Props = {
  rak: RakPenyakit[];
  /** Nama penyakit per kode. */
  nama: Record<string, string>;
  /** Jumlah well terisi per kunciBox(). */
  isi: Record<string, number>;
  /** Box yang sedang dibuka. */
  pilihan?: PosisiBox;
  /** Saat mode pindah, hanya rak ini yang bisa dipilih. */
  rakBoleh?: PosisiRak[] | null;
  /** Tanpa ini, setiap kotak menjadi tautan ke Peta Freezer. */
  saatPilih?: (p: PosisiBox) => void;
  /** Shelf menyala berurutan saat gambar muncul. */
  menyala?: boolean;
};

/** Freezer C2 dari depan: Shelf 5 di atas, tiap kotak satu box. */
export function Freezer({ rak, nama, isi, pilihan, rakBoleh = null, saatPilih, menyala = false }: Props) {
  const grid = useRef<HTMLDivElement>(null);
  /** Box yang disentuh kursor atau fokus keyboard, untuk keterangan di bawah. */
  const [disorot, setDisorot] = useState<PosisiBox | null>(null);
  const [fokus, setFokus] = useState<PosisiBox | null>(null);

  const boleh = (p: PosisiBox) => !rakBoleh || rakBoleh.some((r) => r.shelf === p.shelf && r.rak === p.rak);
  const namaKode = (kode: string | null) => (kode ? (nama[kode] ?? kode) : "Kosong");
  const jumlah = (p: PosisiBox) => isi[kunciBox(p.shelf, p.rak, p.slot, p.box)] ?? 0;
  const sebut = (p: PosisiBox) =>
    `Shelf ${p.shelf}, Rak ${p.rak}, Slot ${p.slot}, Box ${p.box}: ${jumlah(p)} dari ${STRUKTUR.well} well terisi`;

  // Hanya satu kotak yang masuk urutan Tab; sisanya dicapai dengan tombol panah.
  const tujuanTab =
    [fokus, pilihan].find((p) => p && boleh(p)) ??
    (rakBoleh?.[0] ? { ...rakBoleh[0], slot: 1, box: 1 } : { shelf: 1, rak: 1, slot: 1, box: 1 });
  const kunciTab = kunciBox(tujuanTab.shelf, tujuanTab.rak, tujuanTab.slot, tujuanTab.box);

  const tekan = (e: KeyboardEvent, dari: PosisiBox) => {
    let p = geserBox(dari, e.key);
    while (p && !boleh(p)) p = geserBox(p, e.key);
    if (!p) return;
    e.preventDefault();
    const kunci = kunciBox(p.shelf, p.rak, p.slot, p.box);
    grid.current?.querySelector<HTMLElement>(`[data-box="${kunci}"]`)?.focus();
  };

  const kotak = (p: PosisiBox) => {
    const kunci = kunciBox(p.shelf, p.rak, p.slot, p.box);
    const atribut = {
      "data-box": kunci,
      "aria-label": sebut(p),
      tabIndex: kunci === kunciTab ? 0 : -1,
      className: "freezer-box",
      style: { "--isi": `${Math.ceil((jumlah(p) / STRUKTUR.well) * 100)}%` } as CSSProperties,
      onKeyDown: (e: KeyboardEvent) => tekan(e, p),
      onFocus: () => {
        setFokus(p);
        setDisorot(p);
      },
      onBlur: () => setDisorot(null),
      onMouseEnter: () => setDisorot(p),
      onMouseLeave: () => setDisorot(null),
    };
    if (!saatPilih) return <Link key={kunci} href={urlPeta(p)} prefetch={false} {...atribut} />;
    const aktif =
      pilihan !== undefined && kunci === kunciBox(pilihan.shelf, pilihan.rak, pilihan.slot, pilihan.box);
    return (
      <button key={kunci} type="button" disabled={!boleh(p)} aria-pressed={aktif} onClick={() => saatPilih(p)} {...atribut} />
    );
  };

  const keterangan = disorot ?? pilihan;

  return (
    <div className={`freezer ${menyala ? "freezer-menyala" : ""}`}>
      <Pelat />
      <div ref={grid} className="freezer-dalam" role="group" aria-label="Freezer C2, Shelf 5 paling atas">
        {SHELF.map((shelf) => (
          <Shelf key={shelf} shelf={shelf}>
            {urutan(STRUKTUR.rak).map((r) => (
              <div key={r} className="grid grid-cols-4 gap-[3px]">
                {urutan(STRUKTUR.box).flatMap((box) =>
                  urutan(STRUKTUR.slot).map((slot) => kotak({ shelf, rak: r, slot, box })),
                )}
              </div>
            ))}
            {kelompokRak(rak, shelf).map((k, i) => (
              <p
                key={i}
                className="truncate border-t border-awan/35 pt-1 text-[12.5px] leading-tight"
                style={{ gridColumn: `span ${k.lebar}` }}
                title={namaKode(k.kode)}
              >
                {namaKode(k.kode)}
              </p>
            ))}
          </Shelf>
        ))}
        <p className="min-h-9 pt-1.5 pb-1 pl-[30px] text-[13px]">
          {keterangan ? sebut(keterangan) : "Tiap kotak satu box. Klik untuk membukanya."}
        </p>
      </div>
    </div>
  );
}

/** Gambar hiasan untuk halaman Login; isinya bukan data asli. */
export function FreezerHiasan() {
  const penuh: Record<number, number> = { 1: 22, 2: 14, 3: 9, 4: 5, 5: 2 };
  return (
    <div className="freezer freezer-menyala" aria-hidden>
      <Pelat />
      <div className="freezer-dalam">
        {SHELF.map((shelf) => (
          <Shelf key={shelf} shelf={shelf}>
            {urutan(STRUKTUR.rak).map((r) => (
              <div key={r} className="grid grid-cols-4 gap-[3px] pb-1">
                {urutan(STRUKTUR.box * STRUKTUR.slot).map((n) => {
                  const ke = (r - 1) * STRUKTUR.box * STRUKTUR.slot + n;
                  const persen = ke < penuh[shelf] ? 100 : ke === penuh[shelf] ? 45 : 0;
                  return <span key={n} className="freezer-box" style={{ "--isi": `${persen}%` } as CSSProperties} />;
                })}
              </div>
            ))}
          </Shelf>
        ))}
      </div>
    </div>
  );
}

function Pelat() {
  return (
    <p className="flex items-center justify-between py-3 pr-1 pl-2 font-bold text-tinta [font-stretch:118%]">
      Freezer C2
      <span className="rounded-lg bg-merah px-2.5 text-[18.7px] text-awan">−80 °C</span>
    </p>
  );
}

function Shelf({ shelf, children }: { shelf: number; children: React.ReactNode }) {
  return (
    <div
      className="freezer-shelf grid grid-cols-[20px_minmax(0,1fr)] gap-2.5 border-t-2 border-awan/35 py-2 first:border-t-0"
      style={{ "--urutan": shelf } as CSSProperties}
    >
      <span className="self-center text-lg font-bold [font-stretch:118%]">
        <span className="sr-only">Shelf </span>
        {shelf}
      </span>
      <div className="grid grid-cols-4 gap-x-2 gap-y-[5px] sm:gap-x-3">{children}</div>
    </div>
  );
}

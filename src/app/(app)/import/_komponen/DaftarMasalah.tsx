import type { ReactNode } from "react";

export type ItemMasalah = { kunci: string; utama: ReactNode; keterangan: ReactNode };

/** Daftar yang bisa dibuka-tutup untuk error, duplikat, dan sampel gagal. */
export function DaftarMasalah({
  judul,
  penjelasan,
  item,
  nada = "biasa",
}: {
  judul: string;
  penjelasan: string;
  item: ItemMasalah[];
  nada?: "biasa" | "bahaya";
}) {
  if (item.length === 0) return null;
  return (
    <details className="group border-b border-garis py-3">
      <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4">
        <span>
          <span className={`font-medium ${nada === "bahaya" ? "text-bahaya" : "text-teks"}`}>
            {judul}
          </span>
          <span className="ml-2 text-sm text-teks-redup">{penjelasan}</span>
        </span>
        <span className="shrink-0 text-sm text-teks-redup">
          {item.length}
          <span className="ml-3 underline-offset-2 group-open:hidden hover:underline">Lihat</span>
          <span className="ml-3 hidden underline-offset-2 group-open:inline hover:underline">
            Tutup
          </span>
        </span>
      </summary>
      <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-2 text-sm">
        {item.map((i) => (
          <li key={i.kunci} className="flex gap-3">
            <span className="w-28 shrink-0 font-mono text-teks">{i.utama}</span>
            <span className="text-teks-redup">{i.keterangan}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

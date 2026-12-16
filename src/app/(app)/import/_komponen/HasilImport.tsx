import Link from "next/link";
import { CheckCircle2, Printer } from "lucide-react";
import { tombolKedua, tombolUtama } from "@/components/ui";
import { formatIdTabung, LABEL_JENIS } from "@/lib/idTabung";
import type { TabungBatch } from "@/types/database";

export function tautanLabel(waktu: string) {
  return `/label?waktu=${encodeURIComponent(waktu)}`;
}

export function HasilImport({
  waktu,
  jumlahSampel,
  tabung,
  saatImportLagi,
}: {
  waktu: string;
  jumlahSampel: number;
  tabung: TabungBatch[];
  saatImportLagi: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-accent" aria-hidden />
        <div>
          <h2 className="text-lg font-semibold text-teks">
            {jumlahSampel.toLocaleString("id-ID")} sampel tersimpan
          </h2>
          <p className="mt-1 text-sm text-teks-redup">
            {tabung.length.toLocaleString("id-ID")} tabung berstatus Menunggu. Cetak labelnya,
            tempelkan, lalu letakkan tiap tabung di well yang tertera.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={tautanLabel(waktu)} target="_blank" className={tombolUtama}>
          <Printer className="size-4" aria-hidden />
          Cetak label
        </Link>
        <button type="button" onClick={saatImportLagi} className={tombolKedua}>
          Import file lain
        </button>
      </div>

      <div className="max-h-[28rem] overflow-auto rounded-xl border border-garis">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="sticky top-0 bg-permukaan text-teks-redup">
            <tr className="border-b border-garis">
              <th className="px-4 py-2.5 font-normal">Kode lokasi</th>
              <th className="px-4 py-2.5 font-normal">Nomor sampel</th>
              <th className="px-4 py-2.5 font-normal">Jenis</th>
              <th className="px-4 py-2.5 font-normal">Penyakit</th>
              <th className="px-4 py-2.5 font-normal">ID tabung</th>
            </tr>
          </thead>
          <tbody>
            {tabung.map((t) => (
              <tr key={t.id} className="border-b border-garis last:border-0">
                <td className="px-4 py-2 font-mono text-teks">{t.kode_lokasi}</td>
                <td className="px-4 py-2 text-teks">{t.no_sampel}</td>
                <td className="px-4 py-2 text-teks-redup">{LABEL_JENIS[t.jenis]}</td>
                <td className="px-4 py-2 text-teks-redup">{t.penyakit}</td>
                <td className="px-4 py-2 font-mono text-teks-redup">{formatIdTabung(t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

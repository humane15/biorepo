import { AlertTriangle } from "lucide-react";
import { labelRak } from "@/lib/rak";
import { STATUS_TABUNG, type StatPenyakit } from "./tipe";

const BATAS_PENUH = 90;
const angka = (n: number) => Number(n).toLocaleString("id-ID");

/** Seberapa penuh rak milik tiap penyakit, supaya admin tahu kapan perlu menambah rak. */
export function KapasitasPenyakit({ penyakit }: { penyakit: StatPenyakit[] }) {
  return (
    <>
      <ul className="divide-y divide-garis">
        {penyakit.map(({ kode, nama, rak, terisi, kapasitas }) => {
          const persen = kapasitas > 0 ? (terisi / kapasitas) * 100 : 0;
          const penuh = persen >= BATAS_PENUH;
          return (
            <li
              key={kode}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 py-2.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_7.5rem]"
            >
              <div className="min-w-0">
                <p className="font-semibold text-teks">{nama}</p>
                <p className="text-[13px] text-teks-redup">{labelRak(rak)}</p>
                {penuh && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-bahaya">
                    <AlertTriangle className="size-3.5" aria-hidden />
                    Hampir penuh
                  </p>
                )}
              </div>
              <div
                className="order-last col-span-2 h-2.5 overflow-hidden rounded-full bg-sorot sm:order-none sm:col-span-1"
                role="meter"
                aria-valuenow={Math.round(persen)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Rak ${nama} terisi`}
              >
                {terisi > 0 && (
                  <div
                    className={`h-full min-w-1 rounded-full ${penuh ? "bg-merah" : "bg-langit"}`}
                    style={{ width: `${Math.min(persen, 100)}%` }}
                  />
                )}
              </div>
              <p className="text-right whitespace-nowrap">
                <span className="font-semibold text-teks">{angka(terisi)}</span>
                <span className="text-teks-redup"> / {angka(kapasitas)}</span>
              </p>
            </li>
          );
        })}
      </ul>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-teks-redup hover:text-teks">Lihat status tabung sebagai tabel</summary>
        <div className="overflow-x-auto">
          <table className="mt-3 w-full min-w-[26rem] text-left">
            <thead className="text-teks-redup">
              <tr className="border-b border-garis">
                <th className="py-1.5 pr-3 font-normal">Penyakit</th>
                {STATUS_TABUNG.map((s) => (
                  <th key={s.kunci} className="py-1.5 pr-3 text-right font-normal">
                    {s.label}
                  </th>
                ))}
                <th className="py-1.5 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody>
              {penyakit.map((p) => (
                <tr key={p.kode} className="border-b border-garis last:border-0">
                  <td className="py-1.5 pr-3 text-teks">{p.nama}</td>
                  {STATUS_TABUNG.map((s) => (
                    <td key={s.kunci} className="py-1.5 pr-3 text-right text-teks-redup">
                      {angka(p[s.kunci])}
                    </td>
                  ))}
                  <td className="py-1.5 text-right font-semibold text-teks">
                    {angka(STATUS_TABUNG.reduce((n, s) => n + Number(p[s.kunci]), 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-teks-redup">Data lama tidak masuk tabel ini karena status per tabungnya tidak tercatat.</p>
      </details>
    </>
  );
}

import { labelRak } from "@/lib/rak";
import { SEGMEN, type StatPenyakit } from "./tipe";

const angka = (n: number) => Number(n).toLocaleString("id-ID");
const total = (p: StatPenyakit) => SEGMEN.reduce((n, s) => n + Number(p[s.kunci]), 0);

/** Batang bertumpuk horizontal: tabung di freezer per penyakit, dipecah menurut status. */
export function GrafikPenyakit({ data }: { data: StatPenyakit[] }) {
  const maks = Math.max(1, ...data.map(total));

  return (
    <figure>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-teks-redup" aria-label="Legenda">
        {SEGMEN.map((s) => (
          <li key={s.kunci} className="flex items-center gap-2">
            <span className={`size-3 rounded-sm ${s.warna}`} aria-hidden />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="mt-5 space-y-4">
        {data.map((p) => {
          const jml = total(p);
          return (
            <div key={p.kode} className="group relative grid grid-cols-[9.5rem_1fr_3.5rem] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-teks">{p.nama}</p>
                <p className="truncate text-xs text-teks-redup">{labelRak(p.rak)}</p>
              </div>
              <div className="flex h-5 gap-[2px]" style={{ width: `${(jml / maks) * 100}%` }}>
                {SEGMEN.map((s) => {
                  const n = Number(p[s.kunci]);
                  if (n === 0) return null;
                  return (
                    <span
                      key={s.kunci}
                      className={`h-full first:rounded-l last:rounded-r ${s.warna}`}
                      style={{ flexGrow: n, flexBasis: 0, minWidth: 2 }}
                    />
                  );
                })}
                {jml === 0 && <span className="h-full w-px bg-garis-kuat" />}
              </div>
              <p className="text-right text-sm tabular-nums text-teks">{angka(jml)}</p>

              {/* Tooltip saat hover */}
              <div
                role="tooltip"
                className="pointer-events-none absolute left-40 top-full z-10 mt-1 hidden min-w-48 rounded-lg border border-garis-kuat bg-permukaan px-3 py-2 text-xs shadow-xl group-hover:block"
              >
                <p className="mb-1 font-medium text-teks">{p.nama}</p>
                {SEGMEN.map((s) => (
                  <p key={s.kunci} className="flex items-center justify-between gap-4 text-teks-redup">
                    <span className="flex items-center gap-1.5">
                      <span className={`size-2 rounded-sm ${s.warna}`} aria-hidden />
                      {s.label}
                    </span>
                    <span className="tabular-nums text-teks">{angka(Number(p[s.kunci]))}</span>
                  </p>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-teks-redup hover:text-teks">Lihat sebagai tabel</summary>
        <table className="mt-3 w-full text-left">
          <thead className="text-teks-redup">
            <tr className="border-b border-garis">
              <th className="py-1.5 pr-3 font-normal">Penyakit</th>
              {SEGMEN.map((s) => (
                <th key={s.kunci} className="py-1.5 pr-3 text-right font-normal">
                  {s.label}
                </th>
              ))}
              <th className="py-1.5 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.kode} className="border-b border-garis last:border-0">
                <td className="py-1.5 pr-3 text-teks">{p.nama}</td>
                {SEGMEN.map((s) => (
                  <td key={s.kunci} className="py-1.5 pr-3 text-right tabular-nums text-teks-redup">
                    {angka(Number(p[s.kunci]))}
                  </td>
                ))}
                <td className="py-1.5 text-right tabular-nums text-teks">{angka(total(p))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

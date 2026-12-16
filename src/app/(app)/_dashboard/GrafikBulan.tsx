import { batasAtas, type TitikBulan } from "@/lib/dashboard";

const angka = (n: number) => n.toLocaleString("id-ID");

/** Batang vertikal: tabung diterima per bulan (satu seri, jadi tanpa legenda). */
export function GrafikBulan({ data, tahun }: { data: TitikBulan[]; tahun: number }) {
  const atas = batasAtas(Math.max(...data.map((d) => d.jumlah_tabung)));
  const garis = [atas, atas / 2, 0];
  const kosong = data.every((d) => d.jumlah_tabung === 0);

  return (
    <figure>
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
        {/* Sumbu Y */}
        <div className="relative h-48 text-right text-xs tabular-nums text-teks-redup" aria-hidden>
          {garis.map((g) => (
            <span key={g} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - g / atas) * 100}%` }}>
              {angka(g)}
            </span>
          ))}
        </div>
        <div className="relative h-48">
          {garis.map((g) => (
            <span
              key={g}
              className={`absolute inset-x-0 border-t ${g === 0 ? "border-garis-kuat" : "border-garis"}`}
              style={{ top: `${(1 - g / atas) * 100}%` }}
              aria-hidden
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d) => (
              <div key={d.label} className="group relative flex h-full flex-1 items-end justify-center">
                {d.jumlah_tabung > 0 && (
                  <span
                    className="w-[70%] max-w-8 rounded-t bg-langit transition-opacity group-hover:opacity-80"
                    style={{ height: `${(d.jumlah_tabung / atas) * 100}%`, minHeight: 2 }}
                  />
                )}
                <div
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-garis-kuat bg-permukaan px-3 py-2 text-xs shadow-xl group-hover:block"
                >
                  <p className="font-medium text-teks">
                    {d.label} {d.bulan ? tahun : ""}
                  </p>
                  <p className="text-teks-redup">
                    {angka(d.jumlah_tabung)} tabung dari {angka(d.jumlah_sampel)} sampel
                  </p>
                </div>
              </div>
            ))}
          </div>
          {kosong && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-teks-redup">
              Belum ada sampel diterima di tahun {tahun}.
            </p>
          )}
        </div>
        <div />
        <div className="flex gap-[2px] text-center text-[0.625rem] text-teks-redup sm:text-xs" aria-hidden>
          {data.map((d) => (
            <span key={d.label} className="flex-1 truncate">
              {d.label}
            </span>
          ))}
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-teks-redup hover:text-teks">Lihat sebagai tabel</summary>
        <table className="mt-3 w-full text-left">
          <thead className="text-teks-redup">
            <tr className="border-b border-garis">
              <th className="py-1.5 pr-3 font-normal">Bulan</th>
              <th className="py-1.5 pr-3 text-right font-normal">Sampel</th>
              <th className="py-1.5 text-right font-normal">Tabung</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.jumlah_tabung > 0 || d.jumlah_sampel > 0)
              .map((d) => (
                <tr key={d.label} className="border-b border-garis last:border-0">
                  <td className="py-1.5 pr-3 text-teks">{d.label}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums text-teks-redup">{angka(d.jumlah_sampel)}</td>
                  <td className="py-1.5 text-right tabular-nums text-teks">{angka(d.jumlah_tabung)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

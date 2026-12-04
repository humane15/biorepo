import { Construction } from "lucide-react";

type Props = {
  judul: string;
  tahap: number;
  isi: string[];
};

/** Penanda halaman yang fiturnya dibuat di tahap berikutnya. */
export function HalamanSegera({ judul, tahap, isi }: Props) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold text-slate-900">{judul}</h2>
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-aksen-muda text-aksen">
            <Construction className="size-5" aria-hidden />
          </span>
          <div className="space-y-2">
            <p className="font-medium text-slate-800">Halaman ini dibuat di Tahap {tahap}.</p>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">
              {isi.map((baris) => (
                <li key={baris}>{baris}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

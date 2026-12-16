type Props = {
  judul: string;
  tahap: number;
  isi: string[];
};

/** Penanda halaman yang fiturnya dibuat di tahap berikutnya. */
export function HalamanSegera({ judul, tahap, isi }: Props) {
  return (
    <section className="max-w-2xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">{judul}</h1>
        <span className="rounded-full border border-garis-kuat px-2.5 py-0.5 text-xs text-teks-redup">
          Tahap {tahap}
        </span>
      </div>
      <p className="mt-3 text-teks-redup">Halaman ini belum aktif. Isinya nanti:</p>
      <ul className="mt-6 divide-y divide-garis border-y border-garis">
        {isi.map((baris) => (
          <li key={baris} className="flex items-start gap-3 py-3.5 text-teks">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-main" aria-hidden />
            {baris}
          </li>
        ))}
      </ul>
    </section>
  );
}
